import * as XLSX from 'xlsx';
import { Question, QuestionSet, QuestionType } from '../types';

export interface ParseResult {
  success: boolean;
  questions: Question[];
  errors: string[];
  warnings: string[];
}

/**
 * Normalizes text to assist in finding matching column headers and comparing text.
 * Strips Vietnamese diacritics, replaces đ/Đ with d, and trims.
 */
export function normalizeText(str: string): string {
  return String(str ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .trim();
}

/**
 * Normalizes header keys to a clean alphanumeric string for fuzzy matching.
 */
export function cleanHeaderKey(str: string): string {
  return normalizeText(str)
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strips option prefix such as "A. ", "A) ", "A: ", "A - " from option cell content
 */
export function cleanLeadingOptionPrefix(val: string, letter: string): string {
  const s = String(val ?? '').trim();
  return s.replace(new RegExp(`^${letter}\\s*[.)\\-:]\\s*`, 'i'), '').trim();
}

/**
 * Cleans question numbering prefix like "Câu 1: ", "Bài 1. ", "Question 1: "
 */
export function cleanLeadingQuestionPrefix(val: string): string {
  const s = String(val ?? '').trim();
  return s.replace(/^(?:câu|bài|question|q)\s*\d+[\s:.-]+/i, '').trim();
}

export type ColumnRole =
  | 'QUESTION'
  | 'OPT_A'
  | 'OPT_B'
  | 'OPT_C'
  | 'OPT_D'
  | 'ANSWER'
  | 'EXPLANATION'
  | 'SUBJECT'
  | 'POINTS'
  | 'TYPE'
  | 'UNKNOWN';

/**
 * Classifies a column header key to accurately recognize question fields,
 * individual option columns (A/B/C/D), and all variants of answer columns.
 */
export function classifyColumnHeader(headerKey: string): ColumnRole {
  const norm = cleanHeaderKey(headerKey);
  const compact = norm.replace(/\s+/g, '');

  // 1. QUESTION COLUMN
  if (
    (norm.includes('cau hoi') ||
      norm.includes('question') ||
      norm.includes('de bai') ||
      norm.includes('noi dung') ||
      norm === 'content' ||
      norm === 'title' ||
      norm.includes('ten cau hoi')) &&
    !norm.startsWith('dap an') &&
    !norm.startsWith('cau tra loi') &&
    !norm.includes('dap an')
  ) {
    return 'QUESTION';
  }

  // 2. EXPLANATION COLUMN
  if (
    norm.includes('giai thich') ||
    norm.includes('explanation') ||
    norm.includes('ghi chu') ||
    norm.includes('ly do') ||
    norm.includes('note')
  ) {
    return 'EXPLANATION';
  }

  // 3. SUBJECT / TOPIC COLUMN
  if (
    norm.includes('mon') ||
    norm.includes('subject') ||
    norm.includes('chu de') ||
    norm.includes('topic') ||
    norm.includes('linh vuc')
  ) {
    return 'SUBJECT';
  }

  // 4. POINTS COLUMN
  if (norm.includes('diem') || norm.includes('point') || norm.includes('score')) {
    return 'POINTS';
  }

  // 5. TYPE COLUMN
  if (norm === 'type' || norm === 'loai' || norm.includes('loai cau hoi')) {
    return 'TYPE';
  }

  // 6. SPECIFIC OPTION SINGLE-LETTER MATCHES (Only single letter A/B/C/D or single index 1/2/3/4)
  // Must NOT match "Đáp án đúng", "Đáp án (A,B,C,D)", "Đáp án", "Đáp án chọn", etc.
  if (
    norm === 'a' ||
    norm === '1' ||
    /^(?:dap\s*an|phuong\s*an|option|opt|pa|cau|lua\s*chon)\s*[.:\-]?\s*[1a]$/.test(norm)
  ) {
    return 'OPT_A';
  }
  if (
    norm === 'b' ||
    norm === '2' ||
    /^(?:dap\s*an|phuong\s*an|option|opt|pa|cau|lua\s*chon)\s*[.:\-]?\s*[2b]$/.test(norm)
  ) {
    return 'OPT_B';
  }
  if (
    norm === 'c' ||
    norm === '3' ||
    /^(?:dap\s*an|phuong\s*an|option|opt|pa|cau|lua\s*chon)\s*[.:\-]?\s*[3c]$/.test(norm)
  ) {
    return 'OPT_C';
  }
  if (
    norm === 'd' ||
    norm === '4' ||
    /^(?:dap\s*an|phuong\s*an|option|opt|pa|cau|lua\s*chon)\s*[.:\-]?\s*[4d]$/.test(norm)
  ) {
    return 'OPT_D';
  }

  // 7. ANSWER COLUMN
  // Matches all known Vietnamese & English answer header conventions:
  // "Đáp án đúng", "Đáp án", "Correct Answer", "correctAnswer", "Answer", "Correct",
  // "Key", "Đ/A", "ĐA", "D/A", "DA", "Dap an", "Dapan", "Dap an dung", "DapAnDung",
  // "Kết quả", "Phương án đúng", "Đáp án chuẩn", "Đáp án (A,B,C,D)", "Đáp án (A/B/C/D)", "Đáp án (A-D)", v.v.
  if (
    norm.includes('dap an dung') ||
    compact.includes('dapandung') ||
    norm.includes('phuong an dung') ||
    compact.includes('phuongandung') ||
    norm.includes('chinh xac') ||
    norm.includes('chuan') ||
    norm.includes('correct') ||
    norm.includes('answer') ||
    norm.includes('ket qua') ||
    norm.includes('tra loi') ||
    norm.includes('key') ||
    norm === 'd a' ||
    norm === 'da' ||
    compact === 'da' ||
    norm === 'd an' ||
    compact === 'dan' ||
    norm === 'dung' ||
    norm === 'dap an' ||
    compact === 'dapan' ||
    norm.startsWith('dap an') ||
    norm.startsWith('phuong an') ||
    norm === 'ans' ||
    norm === 'khoa'
  ) {
    return 'ANSWER';
  }

  return 'UNKNOWN';
}

/**
 * Resolves teacher's raw correct answer (letters A-D, 1-4, option texts, prefixes)
 * into a standardized uppercase letter ('A' | 'B' | 'C' | 'D') and 0-indexed position (0, 1, 2, 3).
 * Trims whitespace, converts to uppercase, and removes any trailing periods or formatting.
 */
export function resolveCorrectAnswer(
  rawAnswer: unknown,
  options: string[] = [],
  type: QuestionType = 'MULTIPLE_CHOICE'
): { index: number; letter: 'A' | 'B' | 'C' | 'D'; raw: string; matched: boolean } {
  const rawStr = String(rawAnswer ?? '').trim();

  if (type === 'SHORT_ANSWER') {
    return { index: 0, letter: 'A', raw: rawStr, matched: rawStr.length > 0 };
  }

  // If already a valid numeric index 0-3
  if (typeof rawAnswer === 'number') {
    if (rawAnswer >= 0 && rawAnswer < 4) {
      const l = (['A', 'B', 'C', 'D'][rawAnswer] || 'A') as 'A' | 'B' | 'C' | 'D';
      return { index: rawAnswer, letter: l, raw: rawStr, matched: true };
    }
    if (rawAnswer >= 1 && rawAnswer <= 4) {
      const idx = rawAnswer - 1;
      const l = (['A', 'B', 'C', 'D'][idx] || 'A') as 'A' | 'B' | 'C' | 'D';
      return { index: idx, letter: l, raw: rawStr, matched: true };
    }
  }

  if (!rawStr) {
    return { index: 0, letter: 'A', raw: '', matched: false };
  }

  // Strip brackets, quotes, parentheticals, trailing dots/colons: e.g. "(B)", "[C]", "\"A\"", " C. ", "c:"
  const stripped = rawStr
    .replace(/^[([{<"']+|[)\]}>"']+$/g, '')
    .trim()
    .replace(/[.:\-)]+$/, '')
    .trim();

  const cleanStr = cleanHeaderKey(stripped);

  // 1. Direct letter matching: A, B, C, D (handles "A", "b", "A.", "B)", "Đáp án B", "PA C", "Câu D", "Chọn A", "Đ/A: B", "Key: C", " C ")
  const letterMatch = cleanStr.match(/^(?:dap\s*an|phuong\s*an|pa|cau|chon|option|key|d\s*a|da)?\s*([abcd])(?:[\s.:\-)\]]|$)/i);
  if (letterMatch) {
    const matchedLetter = letterMatch[1].toUpperCase() as 'A' | 'B' | 'C' | 'D';
    const idx = ['A', 'B', 'C', 'D'].indexOf(matchedLetter);
    if (idx !== -1) {
      return { index: idx, letter: matchedLetter, raw: rawStr, matched: true };
    }
  }

  // 2. 1-based number matching: 1, 2, 3, 4 (handles "1", "2.", "Đáp án 2", "PA 3")
  const numMatch = cleanStr.match(/^(?:dap\s*an|phuong\s*an|pa|cau|chon|option)?\s*([1-4])(?:[\s.:\-)\]]|$)/i);
  if (numMatch) {
    const idx = parseInt(numMatch[1], 10) - 1;
    const l = (['A', 'B', 'C', 'D'][idx] || 'A') as 'A' | 'B' | 'C' | 'D';
    return { index: idx, letter: l, raw: rawStr, matched: true };
  }

  // 3. 0-based number: "0" -> 0 (Option A)
  if (cleanStr === '0') {
    return { index: 0, letter: 'A', raw: rawStr, matched: true };
  }

  // 4. Match against options text (if teacher wrote option content in the answer column)
  if (options && options.length > 0) {
    const cleanOpts = options.map((opt) =>
      normalizeText(String(opt || '').replace(/^[a-d1-4]\s*[.)\-:]\s*/i, ''))
    );
    const cleanAnsText = normalizeText(stripped.replace(/^[a-d1-4]\s*[.)\-:]\s*/i, ''));

    if (cleanAnsText) {
      // Exact cleaned match
      const exactIdx = cleanOpts.findIndex((opt) => opt && opt === cleanAnsText);
      if (exactIdx !== -1) {
        const l = (['A', 'B', 'C', 'D'][exactIdx] || 'A') as 'A' | 'B' | 'C' | 'D';
        return { index: exactIdx, letter: l, raw: rawStr, matched: true };
      }

      // Exact raw option match
      const rawOptIdx = options.findIndex((opt) => normalizeText(opt) === normalizeText(stripped));
      if (rawOptIdx !== -1) {
        const l = (['A', 'B', 'C', 'D'][rawOptIdx] || 'A') as 'A' | 'B' | 'C' | 'D';
        return { index: rawOptIdx, letter: l, raw: rawStr, matched: true };
      }

      // Substring match
      if (cleanAnsText.length >= 2) {
        const subIdx = cleanOpts.findIndex(
          (opt) => opt && (opt.includes(cleanAnsText) || cleanAnsText.includes(opt))
        );
        if (subIdx !== -1) {
          const l = (['A', 'B', 'C', 'D'][subIdx] || 'A') as 'A' | 'B' | 'C' | 'D';
          return { index: subIdx, letter: l, raw: rawStr, matched: true };
        }
      }
    }
  }

  return { index: 0, letter: 'A', raw: rawStr, matched: false };
}

/**
 * Universal helper to get the 0-indexed position (0, 1, 2, 3) of the correct answer
 * from any Question object or representation.
 */
export function getCorrectOptionIndex(question: {
  correctAnswer?: string | number;
  options?: string[];
  type?: QuestionType;
}): number {
  if (question.type === 'SHORT_ANSWER') return 0;
  return resolveCorrectAnswer(question.correctAnswer, question.options, question.type).index;
}

/**
 * Universal helper to get display text of the correct answer for preview & logs.
 */
export function getCorrectAnswerLabel(question: {
  correctAnswer?: string | number;
  options?: string[];
  type?: QuestionType;
}): string {
  if (question.type === 'SHORT_ANSWER') {
    return String(question.correctAnswer ?? '');
  }
  const idx = getCorrectOptionIndex(question);
  const letter = ['A', 'B', 'C', 'D'][idx] || 'A';
  const text = question.options?.[idx];
  return text ? `${letter}. ${text}` : letter;
}

/**
 * Parse raw text pasted by teachers (supports format like "Câu 1: ... A. ... B. ... Đáp án: A" or "|" delimited)
 */
export function parseQuickText(text: string, defaultSubject = 'Chung'): ParseResult {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const questions: Question[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];

  if (lines.length === 0) {
    return { success: false, questions: [], errors: ['Nội dung dán vào trống.'], warnings: [] };
  }

  // Check if text is pipe-separated (|) or tab-separated
  const isDelimited = lines.some((l) => l.includes('|') || l.includes('\t'));

  if (isDelimited) {
    lines.forEach((line, index) => {
      // Ignore header row if detected
      const lowerLine = cleanHeaderKey(line);
      if (index === 0 && (lowerLine.includes('cau hoi') || lowerLine.includes('question'))) {
        return;
      }

      const delimiter = line.includes('|') ? '|' : '\t';
      const parts = line.split(delimiter).map((p) => p.trim());

      if (parts.length >= 6) {
        // Form: [Subject?] | Question | Option A | Option B | Option C | Option D | Answer | [Explanation?] | [Points?]
        let subj = defaultSubject;
        let qText = '';
        let optA = '';
        let optB = '';
        let optC = '';
        let optD = '';
        let ansRaw = '';
        let expl = '';
        let pts = 20;

        if (parts.length >= 7 && parts[0].length < 25 && !parts[0].includes('?')) {
          // First part is Subject
          subj = parts[0] || defaultSubject;
          qText = parts[1];
          optA = cleanLeadingOptionPrefix(parts[2], 'A');
          optB = cleanLeadingOptionPrefix(parts[3], 'B');
          optC = cleanLeadingOptionPrefix(parts[4], 'C');
          optD = cleanLeadingOptionPrefix(parts[5], 'D');
          ansRaw = parts[6];
          expl = parts[7] || '';
          pts = parseInt(parts[8] || '20', 10) || 20;
        } else {
          qText = parts[0];
          optA = cleanLeadingOptionPrefix(parts[1], 'A');
          optB = cleanLeadingOptionPrefix(parts[2], 'B');
          optC = cleanLeadingOptionPrefix(parts[3], 'C');
          optD = cleanLeadingOptionPrefix(parts[4], 'D');
          ansRaw = parts[5];
          expl = parts[6] || '';
          pts = parseInt(parts[7] || '20', 10) || 20;
        }

        const options = [
          optA || 'Phương án A',
          optB || 'Phương án B',
          optC || 'Phương án C',
          optD || 'Phương án D',
        ];
        const { index: correctIndex } = resolveCorrectAnswer(ansRaw, options, 'MULTIPLE_CHOICE');

        if (qText) {
          questions.push({
            id: `q-quick-${Date.now()}-${questions.length + 1}`,
            subject: subj,
            type: 'MULTIPLE_CHOICE',
            question: cleanLeadingQuestionPrefix(qText),
            options,
            correctAnswer: correctIndex,
            explanation: expl,
            points: pts,
          });
        }
      } else if (parts.length >= 2) {
        // Short answer question: Question | Answer | [Subject]
        questions.push({
          id: `q-quick-${Date.now()}-${questions.length + 1}`,
          subject: parts[2] || defaultSubject,
          type: 'SHORT_ANSWER',
          question: cleanLeadingQuestionPrefix(parts[0]),
          correctAnswer: parts[1].trim(),
          explanation: parts[3] || '',
          points: 20,
        });
      }
    });

    if (questions.length > 0) {
      return { success: true, questions, errors, warnings };
    }
  }

  // Natural text format parser (Câu 1: ... A. ... B. ... Đáp án: ...)
  let curSubject = defaultSubject;
  let curQuestionText = '';
  let curOptions: string[] = [];
  let curAnswer: string | number = 0;
  let curExplanation = '';
  let curPoints = 20;
  let curType: QuestionType = 'MULTIPLE_CHOICE';

  const finalizeCurrentQuestion = () => {
    if (!curQuestionText.trim()) return;

    if (curType === 'MULTIPLE_CHOICE') {
      // Ensure 4 options
      while (curOptions.length < 4) {
        curOptions.push(`Phương án ${['A', 'B', 'C', 'D'][curOptions.length]}`);
      }

      const cleanOpts = [
        cleanLeadingOptionPrefix(curOptions[0], 'A'),
        cleanLeadingOptionPrefix(curOptions[1], 'B'),
        cleanLeadingOptionPrefix(curOptions[2], 'C'),
        cleanLeadingOptionPrefix(curOptions[3], 'D'),
      ];

      const { index: resolvedIndex } = resolveCorrectAnswer(curAnswer, cleanOpts, 'MULTIPLE_CHOICE');

      questions.push({
        id: `q-paste-${Date.now()}-${questions.length + 1}`,
        subject: curSubject,
        type: 'MULTIPLE_CHOICE',
        question: cleanLeadingQuestionPrefix(curQuestionText),
        options: cleanOpts,
        correctAnswer: resolvedIndex,
        explanation: curExplanation.trim(),
        points: curPoints,
      });
    } else {
      questions.push({
        id: `q-paste-${Date.now()}-${questions.length + 1}`,
        subject: curSubject,
        type: 'SHORT_ANSWER',
        question: cleanLeadingQuestionPrefix(curQuestionText),
        correctAnswer: String(curAnswer || 'Chính xác').trim(),
        explanation: curExplanation.trim(),
        points: curPoints,
      });
    }

    // Reset for next
    curQuestionText = '';
    curOptions = [];
    curAnswer = 0;
    curExplanation = '';
    curPoints = 20;
    curType = 'MULTIPLE_CHOICE';
  };

  const questionHeaderRegex = /^(?:câu|bài|question|q)\s*\d+[\s:.-]+(.*)$/i;
  const optARegex = /^[aA][.)\-:]\s*(.*)$/;
  const optBRegex = /^[bB][.)\-:]\s*(.*)$/;
  const optCRegex = /^[cC][.)\-:]\s*(.*)$/;
  const optDRegex = /^[dD][.)\-:]\s*(.*)$/;
  const answerRegex = /^(?:đáp\s*án|dap\s*an|câu\s*trả\s*lời|cau\s*tra\s*loi|phương\s*án\s*đúng|phuong\s*an\s*dung|kết\s*quả|ket\s*qua|đ\/a|đa|da|chọn|chon|answer|key|correct)[\s:.-]+(.*)$/i;
  const explanationRegex = /^(?:giải\s*thích|giai\s*thich|explanation|lý\s*do|ghi\s*chú|note)[\s:.-]+(.*)$/i;
  const subjectRegex = /^(?:môn|mon|chủ\s*đề|chu\s*de|subject)[\s:.-]+(.*)$/i;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check for Subject header
    const subjMatch = line.match(subjectRegex);
    if (subjMatch) {
      curSubject = subjMatch[1].trim() || defaultSubject;
      continue;
    }

    // Check if line starts a new question
    const qMatch = line.match(questionHeaderRegex);
    if (qMatch) {
      finalizeCurrentQuestion();
      curQuestionText = qMatch[1].trim() || line;
      continue;
    }

    // Check Option A
    const matchA = line.match(optARegex);
    if (matchA) {
      curType = 'MULTIPLE_CHOICE';
      curOptions[0] = matchA[1].trim();
      continue;
    }

    // Check Option B
    const matchB = line.match(optBRegex);
    if (matchB) {
      curOptions[1] = matchB[1].trim();
      continue;
    }

    // Check Option C
    const matchC = line.match(optCRegex);
    if (matchC) {
      curOptions[2] = matchC[1].trim();
      continue;
    }

    // Check Option D
    const matchD = line.match(optDRegex);
    if (matchD) {
      curOptions[3] = matchD[1].trim();
      continue;
    }

    // Check Answer
    const ansMatch = line.match(answerRegex);
    if (ansMatch) {
      const rawAns = ansMatch[1].trim();
      curAnswer = rawAns;
      continue;
    }

    // Check Explanation
    const explMatch = line.match(explanationRegex);
    if (explMatch) {
      curExplanation = explMatch[1].trim();
      continue;
    }

    // If we have question text but no options yet, and line doesn't match options, append to question
    if (curQuestionText && curOptions.length === 0) {
      curQuestionText += ' ' + line;
    } else if (!curQuestionText) {
      // First question without "Câu X:" prefix
      curQuestionText = line;
    }
  }

  finalizeCurrentQuestion();

  if (questions.length === 0) {
    errors.push('Không nhận diện được câu hỏi nào từ văn bản. Vui lòng kiểm tra định dạng mẫu.');
  }

  return {
    success: questions.length > 0,
    questions,
    errors,
    warnings,
  };
}

/**
 * Parse Excel (.xlsx, .xls) or CSV file ArrayBuffer/String using sheetJS
 */
export function parseExcelOrCSV(data: ArrayBuffer | string, defaultSubject = 'Tổng Hợp'): ParseResult {
  try {
    const workbook = XLSX.read(data, { type: typeof data === 'string' ? 'string' : 'array' });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return { success: false, questions: [], errors: ['File Excel/CSV không có trang tính nào.'], warnings: [] };
    }

    const worksheet = workbook.Sheets[sheetName];

    // Auto-detect header row index: score the first 10 rows to locate the true header row
    const rawRows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1, defval: '' });
    let headerRowIndex = 0;
    let maxHeaderScore = 0;

    for (let i = 0; i < Math.min(rawRows.length, 12); i++) {
      const r = rawRows[i] || [];
      const nonEmpty = r.filter((cell) => String(cell ?? '').trim() !== '').length;
      if (nonEmpty < 2) continue;

      let score = 0;
      for (const cell of r) {
        const cellStr = String(cell ?? '').trim();
        if (!cellStr) continue;
        const role = classifyColumnHeader(cellStr);
        if (role === 'QUESTION') score += 4;
        else if (role === 'ANSWER') score += 4;
        else if (role === 'OPT_A' || role === 'OPT_B' || role === 'OPT_C' || role === 'OPT_D') score += 2;
        else if (role === 'EXPLANATION' || role === 'SUBJECT' || role === 'POINTS') score += 1;
      }

      if (score > maxHeaderScore) {
        maxHeaderScore = score;
        headerRowIndex = i;
      }
    }

    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
      range: headerRowIndex,
      defval: '',
    });

    if (!rows || rows.length === 0) {
      return { success: false, questions: [], errors: ['Trang tính rỗng, không tìm thấy dữ liệu.'], warnings: [] };
    }

    const questions: Question[] = [];
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check if the table has an ANSWER column in its headers
    let sheetHasAnswerCol = false;
    const sampleKeys = Object.keys(rows[0] || {});
    for (const k of sampleKeys) {
      if (classifyColumnHeader(k) === 'ANSWER') {
        sheetHasAnswerCol = true;
        break;
      }
    }

    if (!sheetHasAnswerCol) {
      warnings.push(
        'CẢNH BÁO: Không phát hiện cột "Đáp án đúng" (hoặc "Đáp án", "Correct Answer", "Key") trong file Excel. Hệ thống tạm thời chọn đáp án A, vui lòng kiểm tra và sửa lại trước khi lưu!'
      );
    }

    // Process each row
    rows.forEach((row, rowIndex) => {
      let questionText = '';
      let optA = '';
      let optB = '';
      let optC = '';
      let optD = '';
      let answerRaw = '';
      let subject = defaultSubject;
      let explanation = '';
      let points = 20;
      let type: QuestionType = 'MULTIPLE_CHOICE';

      for (const key of Object.keys(row)) {
        const val = String(row[key] ?? '').trim();
        if (!val) continue;

        const role = classifyColumnHeader(key);

        switch (role) {
          case 'QUESTION':
            questionText = val;
            break;
          case 'ANSWER':
            answerRaw = val;
            break;
          case 'OPT_A':
            optA = cleanLeadingOptionPrefix(val, 'A');
            break;
          case 'OPT_B':
            optB = cleanLeadingOptionPrefix(val, 'B');
            break;
          case 'OPT_C':
            optC = cleanLeadingOptionPrefix(val, 'C');
            break;
          case 'OPT_D':
            optD = cleanLeadingOptionPrefix(val, 'D');
            break;
          case 'EXPLANATION':
            explanation = val;
            break;
          case 'SUBJECT':
            subject = val;
            break;
          case 'POINTS':
            points = parseInt(val, 10) || 20;
            break;
          case 'TYPE': {
            const normVal = normalizeText(val);
            if (
              normVal.includes('ngan') ||
              normVal.includes('short') ||
              normVal.includes('tu luan') ||
              normVal.includes('dien tu')
            ) {
              type = 'SHORT_ANSWER';
            }
            break;
          }
          default:
            break;
        }
      }

      // If headers didn't capture columns, check positional fallback (if row has values in columns 0..6)
      if (!questionText) {
        const rowVals = Object.values(row).map((v) => String(v ?? '').trim());
        if (rowVals.length >= 6) {
          let startIdx = 0;
          if (/^\d+$/.test(rowVals[0]) && rowVals[1]) {
            startIdx = 1;
          }
          if (rowVals[startIdx]) {
            questionText = rowVals[startIdx];
            optA = cleanLeadingOptionPrefix(rowVals[startIdx + 1] || '', 'A');
            optB = cleanLeadingOptionPrefix(rowVals[startIdx + 2] || '', 'B');
            optC = cleanLeadingOptionPrefix(rowVals[startIdx + 3] || '', 'C');
            optD = cleanLeadingOptionPrefix(rowVals[startIdx + 4] || '', 'D');
            answerRaw = rowVals[startIdx + 5] || '';
            if (rowVals[startIdx + 6]) explanation = rowVals[startIdx + 6];
          }
        }
      }

      // If question text found
      if (questionText) {
        const hasOptions = Boolean(optA || optB || optC || optD);
        const isShort = type === 'SHORT_ANSWER' || (!hasOptions && answerRaw.trim().length > 0);

        if (isShort) {
          // Short answer: preserve verbatim text from teacher
          questions.push({
            id: `q-excel-${Date.now()}-${rowIndex + 1}`,
            subject,
            type: 'SHORT_ANSWER',
            question: cleanLeadingQuestionPrefix(questionText),
            correctAnswer: answerRaw.trim(),
            explanation,
            points,
          });
        } else {
          const options = [
            optA || 'Phương án A',
            optB || 'Phương án B',
            optC || 'Phương án C',
            optD || 'Phương án D',
          ];
          const resolved = resolveCorrectAnswer(answerRaw, options, 'MULTIPLE_CHOICE');

          if (!resolved.matched && sheetHasAnswerCol) {
            warnings.push(
              `Câu ${rowIndex + 1} ("${cleanLeadingQuestionPrefix(questionText).slice(0, 30)}..."): Không tìm thấy giá trị đáp án hợp lệ trong file (giá trị: "${answerRaw || 'ô trống'}"). Hệ thống tạm gán A, vui lòng kiểm tra lại.`
            );
          }

          questions.push({
            id: `q-excel-${Date.now()}-${rowIndex + 1}`,
            subject,
            type: 'MULTIPLE_CHOICE',
            question: cleanLeadingQuestionPrefix(questionText),
            options,
            correctAnswer: resolved.letter, // Explicitly letter 'A', 'B', 'C', 'D'
            explanation,
            points,
          });
        }
      }
    });

    return {
      success: questions.length > 0,
      questions,
      errors: questions.length === 0 ? ['Không tìm thấy cột câu hỏi hợp lệ trong bảng tính.'] : [],
      warnings,
    };
  } catch (err: unknown) {
    return {
      success: false,
      questions: [],
      errors: [`Lỗi khi đọc file Excel/CSV: ${err instanceof Error ? err.message : String(err)}`],
      warnings: [],
    };
  }
}

/**
 * Download sample CSV / Excel template
 */
export function downloadSampleExcel(asExcel = true) {
  const sampleData = [
    {
      'Môn Học': 'Toán Học',
      'Câu Hỏi': 'Số chẵn lớn nhất có 2 chữ số khác nhau là số nào?',
      'Phương Án A': '99',
      'Phương Án B': '98',
      'Phương Án C': '96',
      'Phương Án D': '90',
      'Đáp Án Đúng': 'B',
      'Giải Thích': 'Số 98 là số chẵn có 2 chữ số khác nhau lớn nhất.',
      'Điểm': 20,
    },
    {
      'Môn Học': 'Tiếng Anh',
      'Câu Hỏi': 'Từ nào sau đây có nghĩa là "Mặt Trời" trong tiếng Anh?',
      'Phương Án A': 'Moon',
      'Phương Án B': 'Sun',
      'Phương Án C': 'Star',
      'Phương Án D': 'Sky',
      'Đáp Án Đúng': 'B',
      'Giải Thích': 'Sun nghĩa là Mặt trời.',
      'Điểm': 20,
    },
    {
      'Môn Học': 'Lịch Sử - Địa Lý',
      'Câu Hỏi': 'Đỉnh núi cao nhất Việt Nam có tên là gì?',
      'Phương Án A': 'Phan Xi Păng',
      'Phương Án B': 'Bà Đen',
      'Phương Án C': 'Bạch Mộc Lương Tử',
      'Phương Án D': 'Pu Si Lung',
      'Đáp Án Đúng': 'A',
      'Giải Thích': 'Phan Xi Păng cao 3.143m thuộc dãy Hoàng Liên Sơn.',
      'Điểm': 20,
    },
    {
      'Môn Học': 'Đố Vui',
      'Câu Hỏi': 'Cái gì chặt không đứt, bứt không rời, phơi không khô, đốt không cháy?',
      'Phương Án A': '',
      'Phương Án B': '',
      'Phương Án C': '',
      'Phương Án D': '',
      'Đáp Án Đúng': 'Dòng nước',
      'Giải Thích': 'Đáp án là dòng nước!',
      'Điểm': 30,
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'MauCauHoi');

  if (asExcel) {
    XLSX.writeFile(workbook, 'mau_bo_cau_hoi_freeze_and_win.xlsx');
  } else {
    XLSX.writeFile(workbook, 'mau_bo_cau_hoi_freeze_and_win.csv');
  }
}

/**
 * Export current questions to Excel or CSV
 */
export function exportQuestionsToExcel(questions: Question[], fileName = 'bo_cau_hoi') {
  const exportRows = questions.map((q, idx) => {
    let answerText = '';
    if (q.type === 'MULTIPLE_CHOICE') {
      const idxAns = getCorrectOptionIndex(q);
      answerText = ['A', 'B', 'C', 'D'][idxAns] || 'A';
    } else {
      answerText = String(q.correctAnswer ?? '');
    }

    return {
      'STT': idx + 1,
      'Môn Học': q.subject,
      'Loại': q.type === 'MULTIPLE_CHOICE' ? 'Trắc nghiệm' : 'Trả lời ngắn',
      'Câu Hỏi': q.question,
      'Phương Án A': q.options?.[0] || '',
      'Phương Án B': q.options?.[1] || '',
      'Phương Án C': q.options?.[2] || '',
      'Phương Án D': q.options?.[3] || '',
      'Đáp Án Đúng': answerText,
      'Giải Thích': q.explanation || '',
      'Điểm': q.points,
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(exportRows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'CauHoi');
  XLSX.writeFile(workbook, `${fileName}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/**
 * Export full Question Set as JSON
 */
export function exportQuestionSetJSON(set: QuestionSet | Question[], name = 'bo_cau_hoi') {
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(set, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `${name}_${new Date().toISOString().slice(0, 10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}
