import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  setPersistence,
  browserLocalPersistence,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  collection, 
  query, 
  where, 
  getDocs, 
  writeBatch,
  getDocFromServer
} from 'firebase/firestore';

import firebaseConfigJson from '../../firebase-applet-config.json';
import { Question, QuestionSet, QuestionSetVisibility, QuestionType, TeacherUser } from '../types';
import { resolveCorrectAnswer } from '../utils/questionParser';

// Resolve configuration dynamically with environment variable support for production deployments (e.g. Vercel)
const metaEnv = (typeof import.meta !== 'undefined' ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env : undefined);

export const firebaseConfig = {
  apiKey: metaEnv?.VITE_FIREBASE_API_KEY || firebaseConfigJson.apiKey,
  authDomain: metaEnv?.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfigJson.authDomain,
  projectId: metaEnv?.VITE_FIREBASE_PROJECT_ID || firebaseConfigJson.projectId,
  appId: metaEnv?.VITE_FIREBASE_APP_ID || firebaseConfigJson.appId,
  firestoreDatabaseId: metaEnv?.VITE_FIREBASE_FIRESTORE_DATABASE_ID || firebaseConfigJson.firestoreDatabaseId || '(default)',
  storageBucket: metaEnv?.VITE_FIREBASE_STORAGE_BUCKET || firebaseConfigJson.storageBucket,
  messagingSenderId: metaEnv?.VITE_FIREBASE_MESSAGING_SENDER_ID || firebaseConfigJson.messagingSenderId,
};

// Initialize Firebase App & Services
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Guarantee browser local persistence across sessions and reloads
setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.warn('Firebase setPersistence notice:', err);
});

// Comprehensive Vietnamese error formatter for Firebase Auth
export function formatAuthError(error: unknown): string {
  if (!error) return 'Đã xảy ra lỗi không xác định.';
  const code = (error as { code?: string })?.code || '';
  const message = error instanceof Error ? error.message : String(error);

  // 1. auth/operation-not-allowed
  if (code === 'auth/operation-not-allowed' || message.includes('auth/operation-not-allowed') || message.includes('operation-not-allowed')) {
    return 'Đăng nhập Google chưa được bật. Vui lòng liên hệ quản trị viên hoặc kích hoạt Google Sign-in Provider trong Firebase Console (Authentication > Sign-in method).';
  }

  // 2. auth/popup-closed-by-user
  if (code === 'auth/popup-closed-by-user' || message.includes('auth/popup-closed-by-user') || message.includes('popup-closed-by-user')) {
    return 'Cửa sổ chọn tài khoản Google đã bị đóng trước khi hoàn tất xác thực. Thầy/Cô vui lòng thử lại.';
  }

  // 3. auth/popup-blocked
  if (code === 'auth/popup-blocked' || message.includes('auth/popup-blocked') || message.includes('popup-blocked')) {
    return 'Trình duyệt đã chặn cửa sổ đăng nhập Google. Vui lòng cho phép popup trên trình duyệt và thử lại.';
  }

  // 4. auth/unauthorized-domain
  if (code === 'auth/unauthorized-domain' || message.includes('auth/unauthorized-domain') || message.includes('unauthorized-domain')) {
    return 'Tên miền tang-thi-xuan-tuyen.vercel.app chưa được cấp phép. Vui lòng thêm tên miền này vào Authorized Domains trong Firebase Console.';
  }

  // 5. auth/account-exists-with-different-credential
  if (code === 'auth/account-exists-with-different-credential' || message.includes('account-exists-with-different-credential')) {
    return 'Email này đã được đăng ký bằng phương thức khác. Vui lòng đăng nhập bằng mật khẩu hoặc phương thức đã dùng trước đó.';
  }

  // 6. auth/network-request-failed
  if (code === 'auth/network-request-failed' || message.includes('network-request-failed') || message.includes('network error')) {
    return 'Lỗi kết nối mạng. Vui lòng kiểm tra lại đường truyền internet và thử lại.';
  }

  // Standard authentication errors
  if (code === 'auth/invalid-credential' || message.includes('auth/invalid-credential') || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Email hoặc mật khẩu không chính xác. Thầy/Cô vui lòng kiểm tra lại hoặc bấm "Quên mật khẩu".';
  }
  if (code === 'auth/email-already-in-use' || message.includes('auth/email-already-in-use')) {
    return 'Email này đã được sử dụng để tạo tài khoản trước đó. Thầy/Cô vui lòng chuyển sang "Đăng nhập" hoặc bấm "Quên mật khẩu".';
  }
  if (code === 'auth/weak-password' || message.includes('auth/weak-password')) {
    return 'Mật khẩu quá ngắn hoặc không đủ mạnh. Mật khẩu cần có tối thiểu 6 ký tự để bảo đảm an toàn.';
  }
  if (code === 'auth/too-many-requests' || message.includes('auth/too-many-requests')) {
    return 'Hệ thống tạm thời khóa do có quá nhiều lần thử đăng nhập không thành công. Thầy/Cô vui lòng chờ vài phút rồi thử lại.';
  }
  if (code === 'auth/cancelled-popup-request' || message.includes('auth/cancelled-popup-request')) {
    return 'Yêu cầu đăng nhập đã bị gián đoạn. Thầy/Cô vui lòng thử lại.';
  }
  if (code === 'auth/invalid-email' || message.includes('auth/invalid-email')) {
    return 'Định dạng email không hợp lệ (Ví dụ đúng: giaovien@truong.edu.vn).';
  }

  return 'Đã xảy ra lỗi trong quá trình xử lý. Thầy/Cô vui lòng thử lại.';
}

// Error Handling Infrastructure per Firebase Skill Specs
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test initial connection
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client appears offline or connecting...');
    }
    return false;
  }
}

// Helper: Generate clean 6-character alphanumeric share code (e.g. ABC123)
export function generateShareCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// ================= AUTHENTICATION SERVICES ================= //

export async function registerTeacher(email: string, password: string, name: string, school = ''): Promise<TeacherUser> {
  const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const user = userCredential.user;

  if (name.trim()) {
    await updateProfile(user, { displayName: name.trim() });
  }

  const teacherProfile: TeacherUser = {
    uid: user.uid,
    email: user.email || email.trim(),
    name: name.trim() || user.email?.split('@')[0] || 'Giáo viên',
    school: school.trim() || 'Trường học',
    createdAt: new Date().toISOString(),
  };

  const payload = {
    uid: teacherProfile.uid,
    email: teacherProfile.email,
    name: teacherProfile.name,
    school: teacherProfile.school,
    createdAt: teacherProfile.createdAt,
    updatedAt: new Date().toISOString(),
  };

  try {
    await setDoc(doc(db, 'teachers', user.uid), payload, { merge: true });
    await setDoc(doc(db, 'users', user.uid), payload, { merge: true });
  } catch (err) {
    console.warn('Sync teacher profile warning:', err);
  }

  return teacherProfile;
}

export async function loginTeacher(email: string, password: string): Promise<TeacherUser> {
  const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const user = userCredential.user;
  return await getOrSyncTeacherProfile(user);
}

export async function loginWithGoogleTeacher(): Promise<TeacherUser> {
  const provider = new GoogleAuthProvider();
  // Open account chooser prompt for Google sign-in
  provider.setCustomParameters({
    prompt: 'select_account',
  });
  const userCredential = await signInWithPopup(auth, provider);
  const user = userCredential.user;
  return await getOrSyncTeacherProfile(user);
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logoutTeacher(): Promise<void> {
  await signOut(auth);
}

export async function getOrSyncTeacherProfile(user: FirebaseUser): Promise<TeacherUser> {
  const teacherDocRef = doc(db, 'teachers', user.uid);
  const userDocRef = doc(db, 'users', user.uid);

  let existingSchool = '';
  let createdAt = new Date().toISOString();

  try {
    const snap = await getDoc(teacherDocRef);
    if (snap.exists()) {
      const data = snap.data();
      existingSchool = data.school || '';
      createdAt = data.createdAt || createdAt;
    } else {
      const uSnap = await getDoc(userDocRef);
      if (uSnap.exists()) {
        const uData = uSnap.data();
        existingSchool = uData.school || '';
        createdAt = uData.createdAt || createdAt;
      }
    }
  } catch (err) {
    console.warn('Could not read existing teacher profile, proceeding with sync:', err);
  }

  const teacherProfile: TeacherUser = {
    uid: user.uid,
    email: user.email || '',
    name: user.displayName || user.email?.split('@')[0] || 'Giáo viên',
    photoURL: user.photoURL || undefined,
    school: existingSchool,
    createdAt: createdAt,
  };

  const payload = {
    uid: teacherProfile.uid,
    email: teacherProfile.email,
    name: teacherProfile.name,
    photoURL: teacherProfile.photoURL || null,
    school: teacherProfile.school || '',
    createdAt: teacherProfile.createdAt,
    updatedAt: new Date().toISOString(),
  };

  try {
    await setDoc(teacherDocRef, payload, { merge: true });
    await setDoc(userDocRef, payload, { merge: true });
  } catch (err) {
    console.warn('Firestore teacher profile sync warning:', err);
  }

  return teacherProfile;
}

export function subscribeToAuth(callback: (user: TeacherUser | null) => void) {
  return onAuthStateChanged(auth, async (firebaseUser) => {
    if (firebaseUser) {
      try {
        const profile = await getOrSyncTeacherProfile(firebaseUser);
        callback(profile);
      } catch (e) {
        console.error('Error fetching teacher profile on auth change:', e);
        callback({
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          name: firebaseUser.displayName || 'Giáo viên',
          photoURL: firebaseUser.photoURL || undefined,
        });
      }
    } else {
      callback(null);
    }
  });
}

// ================= FIRESTORE QUESTION BANK SERVICES ================= //
// Subcollection pattern: teachers/{uid}/questionSets/{questionSetId}

/**
 * Normalizes any question object into standard Question format
 * Supports diverse field namings (prompt, content, text, answer, correctIndex, object options, etc.)
 */
export function normalizeQuestion(raw: any, index: number, fallbackSetId = ''): Question {
  if (!raw || typeof raw !== 'object') {
    return {
      id: `q_${fallbackSetId || 'set'}_${index + 1}`,
      questionSetId: fallbackSetId,
      order: index + 1,
      subject: 'Tổng Hợp',
      type: 'MULTIPLE_CHOICE',
      question: `Câu hỏi số ${index + 1}`,
      options: ['Lựa chọn A', 'Lựa chọn B', 'Lựa chọn C', 'Lựa chọn D'],
      correctAnswer: 0,
      explanation: '',
      points: 20,
      used: false,
    };
  }

  // 1. Question content
  const questionText = String(
    raw.question ||
    raw.prompt ||
    raw.content ||
    raw.title ||
    raw.text ||
    `Câu hỏi số ${index + 1}`
  ).trim();

  // 2. Question type
  const type: QuestionType = raw.type === 'SHORT_ANSWER' ? 'SHORT_ANSWER' : 'MULTIPLE_CHOICE';

  // 3. Options handling (handles array, object {A, B, C, D}, or answers array)
  let options: string[] = [];
  if (Array.isArray(raw.options)) {
    options = raw.options.map((opt: any) => String(opt ?? '').trim());
  } else if (raw.options && typeof raw.options === 'object') {
    const keys = ['A', 'B', 'C', 'D', '0', '1', '2', '3'];
    const collected: string[] = [];
    for (const k of keys) {
      if (raw.options[k] !== undefined) {
        collected.push(String(raw.options[k]).trim());
      }
    }
    options = collected.length > 0 ? collected : Object.values(raw.options).map((v: any) => String(v ?? '').trim());
  } else if (Array.isArray(raw.answers)) {
    options = raw.answers.map((a: any) =>
      typeof a === 'object' && a !== null ? String(a.text || a.content || a.label || '').trim() : String(a ?? '').trim()
    );
  }

  // Guarantee at least 4 options for MULTIPLE_CHOICE
  if (type === 'MULTIPLE_CHOICE') {
    while (options.length < 4) {
      const label = String.fromCharCode(65 + options.length);
      options.push(`Lựa chọn ${label}`);
    }
  }

  // 4. Correct answer handling
  let rawAns: unknown = 0;
  if (raw.correctAnswer !== undefined && raw.correctAnswer !== null && raw.correctAnswer !== '') {
    rawAns = raw.correctAnswer;
  } else if (raw.answer !== undefined && raw.answer !== null && raw.answer !== '') {
    rawAns = raw.answer;
  } else if (raw.correct !== undefined && raw.correct !== null && raw.correct !== '') {
    rawAns = raw.correct;
  } else if (raw.correctIndex !== undefined && raw.correctIndex !== null) {
    rawAns = raw.correctIndex;
  } else if (raw.rightAnswer !== undefined && raw.rightAnswer !== null) {
    rawAns = raw.rightAnswer;
  }

  let correctAnswer: string | number;
  if (type === 'SHORT_ANSWER') {
    correctAnswer = String(rawAns ?? '').trim();
  } else {
    correctAnswer = resolveCorrectAnswer(rawAns, options, 'MULTIPLE_CHOICE').letter;
  }

  // 5. Points
  const points = typeof raw.points === 'number' && raw.points > 0 ? raw.points : 20;

  // 6. ID
  const id = String(raw.id || raw._id || raw.key || `q_${fallbackSetId || 'set'}_${index + 1}`);

  return {
    id,
    questionSetId: raw.questionSetId || fallbackSetId,
    ownerId: raw.ownerId,
    subject: raw.subject || 'Tổng Hợp',
    gradeLevel: raw.gradeLevel || raw.grade,
    type,
    question: questionText,
    options,
    correctAnswer,
    explanation: raw.explanation || raw.explain || raw.note || '',
    imageUrl: raw.imageUrl || raw.image || raw.photoURL || '',
    points,
    order: typeof raw.order === 'number' ? raw.order : index + 1,
    used: false,
  };
}

/**
 * Fetch all question sets owned by the logged-in teacher
 * Path: teachers/{ownerId}/questionSets
 */
export async function getMyQuestionSets(ownerId: string): Promise<QuestionSet[]> {
  const path = `teachers/${ownerId}/questionSets`;
  try {
    const setsMap = new Map<string, QuestionSet>();

    // 1. Primary: Subcollection teachers/{ownerId}/questionSets
    try {
      const subColRef = collection(db, 'teachers', ownerId, 'questionSets');
      const snap = await getDocs(subColRef);
      snap.forEach((d) => {
        const data = d.data();
        const rawQuestions = Array.isArray(data.questions) ? data.questions : [];
        const questionsList: Question[] = rawQuestions.map((q: any, idx: number) => normalizeQuestion(q, idx, d.id));
        const qs: QuestionSet = {
          id: d.id,
          name: data.title || data.name || 'Bộ câu hỏi',
          title: data.title || data.name || 'Bộ câu hỏi',
          description: data.description || '',
          subject: data.subject || 'Tổng Hợp',
          grade: data.grade || 'Tất cả khối',
          questionCount: data.questionCount || questionsList.length,
          visibility: data.visibility || 'private',
          shareCode: data.shareCode || '',
          ownerId: data.ownerId || ownerId,
          ownerName: data.ownerName || 'Giáo viên',
          createdAt: data.createdAt || '',
          updatedAt: data.updatedAt || '',
          questions: questionsList,
        };
        setsMap.set(d.id, qs);
      });
    } catch (subErr) {
      console.warn('Subcollection teachers questionSets read notice:', subErr);
    }

    // 2. Legacy fallback: Root questionSets where ownerId == ownerId
    try {
      const legacyQuery = query(
        collection(db, 'questionSets'),
        where('ownerId', '==', ownerId)
      );
      const legacySnap = await getDocs(legacyQuery);
      legacySnap.forEach((d) => {
        if (!setsMap.has(d.id)) {
          const data = d.data();
          const rawQuestions = Array.isArray(data.questions) ? data.questions : [];
          const questionsList: Question[] = rawQuestions.map((q: any, idx: number) => normalizeQuestion(q, idx, d.id));
          setsMap.set(d.id, {
            id: d.id,
            name: data.title || data.name || 'Bộ câu hỏi',
            title: data.title || data.name || 'Bộ câu hỏi',
            description: data.description || '',
            subject: data.subject || 'Tổng Hợp',
            grade: data.grade || 'Tất cả khối',
            questionCount: data.questionCount || questionsList.length,
            visibility: data.visibility || 'private',
            shareCode: data.shareCode || '',
            ownerId: data.ownerId || ownerId,
            ownerName: data.ownerName || 'Giáo viên',
            createdAt: data.createdAt || '',
            updatedAt: data.updatedAt || '',
            questions: questionsList,
          });
        }
      });
    } catch (legErr) {
      console.warn('Legacy questionSets read notice:', legErr);
    }

    const sets = Array.from(setsMap.values());
    sets.sort((a, b) => (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || ''));
    return sets;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

/**
 * Fetch public question sets in the community library
 */
export async function getPublicQuestionSets(searchKeyword = '', subject = '', grade = ''): Promise<QuestionSet[]> {
  const path = 'publicQuestionSets';
  try {
    const setsMap = new Map<string, QuestionSet>();

    // 1. Check publicQuestionSets collection
    try {
      const snap = await getDocs(collection(db, 'publicQuestionSets'));
      snap.forEach((d) => {
        const data = d.data();
        const questionsList: Question[] = Array.isArray(data.questions) ? data.questions : [];
        const qs: QuestionSet = {
          id: d.id,
          name: data.title || data.name || 'Bộ câu hỏi',
          title: data.title || data.name || 'Bộ câu hỏi',
          description: data.description || '',
          subject: data.subject || 'Tổng Hợp',
          grade: data.grade || 'Tất cả khối',
          questionCount: data.questionCount || questionsList.length,
          visibility: 'public',
          shareCode: data.shareCode || '',
          ownerId: data.ownerId,
          ownerName: data.ownerName || 'Giáo viên',
          createdAt: data.createdAt || '',
          updatedAt: data.updatedAt || '',
          questions: questionsList,
        };
        setsMap.set(d.id, qs);
      });
    } catch (e) {
      console.warn('publicQuestionSets read skipped:', e);
    }

    // 2. Legacy root questionSets where visibility == 'public'
    try {
      const q = query(
        collection(db, 'questionSets'),
        where('visibility', '==', 'public')
      );
      const snap = await getDocs(q);
      snap.forEach((d) => {
        if (!setsMap.has(d.id)) {
          const data = d.data();
          setsMap.set(d.id, {
            id: d.id,
            name: data.title || data.name || 'Bộ câu hỏi',
            title: data.title || data.name || 'Bộ câu hỏi',
            description: data.description || '',
            subject: data.subject || 'Tổng Hợp',
            grade: data.grade || 'Tất cả khối',
            questionCount: data.questionCount || 0,
            visibility: 'public',
            shareCode: data.shareCode || '',
            ownerId: data.ownerId,
            ownerName: data.ownerName || 'Giáo viên',
            createdAt: data.createdAt || '',
            updatedAt: data.updatedAt || '',
            questions: [],
          });
        }
      });
    } catch (e) {
      console.warn('Legacy public questionSets query notice:', e);
    }

    let sets = Array.from(setsMap.values());

    // Client-side filtering for keyword, subject, grade
    if (searchKeyword.trim()) {
      const kw = searchKeyword.toLowerCase().trim();
      sets = sets.filter((s) => 
        s.name.toLowerCase().includes(kw) || 
        (s.description && s.description.toLowerCase().includes(kw)) ||
        (s.ownerName && s.ownerName.toLowerCase().includes(kw))
      );
    }
    if (subject && subject !== 'Tất cả') {
      sets = sets.filter((s) => s.subject === subject);
    }
    if (grade && grade !== 'Tất cả') {
      sets = sets.filter((s) => s.grade === grade);
    }

    sets.sort((a, b) => (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || ''));
    return sets;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

/**
 * Loads and normalizes question sets for running in the game.
 * Implements comprehensive multi-tier fallback checking:
 * 1. set.questions in memory
 * 2. teachers/{targetUid}/questionSets/{setId} (with data.questions or questions subcollection)
 * 3. teachers/{currentUid}/questionSets/{setId}
 * 4. shareCodes/{shareCode}
 * 5. questionSets/{setId} (root collection)
 * 6. publicQuestionSets/{setId}
 * 7. root questions collection
 * Logs structured [PLAY] status tags to console.
 */
export async function loadQuestionsForGame(
  target: QuestionSet | string,
  teacherUid?: string
): Promise<{ questions: Question[]; resolvedSet: QuestionSet }> {
  if (!db || !auth) {
    throw new Error('FIREBASE_NOT_INITIALIZED');
  }

  const setId: string = typeof target === 'string' ? target : target.id;
  const targetSet: QuestionSet | undefined = typeof target === 'string' ? undefined : target;
  const setTitle = targetSet?.title || targetSet?.name || 'Bộ câu hỏi';
  const ownerId = targetSet?.ownerId || teacherUid || auth.currentUser?.uid;
  const shareCode = targetSet?.shareCode || '';

  console.log(`[PLAY] Bắt đầu tải bộ câu hỏi ID: ${setId} ("${setTitle}")`);
  console.log(`[PLAY] UID giáo viên hiện tại: ${auth.currentUser?.uid || teacherUid || 'Chưa đăng nhập'}`);

  // Step 1: If questions already exist in targetSet and non-empty
  if (targetSet && Array.isArray(targetSet.questions) && targetSet.questions.length > 0) {
    const norm = targetSet.questions.map((q, idx) => normalizeQuestion(q, idx, setId));
    if (norm.length > 0) {
      console.log('[PLAY] Kết quả đọc Firestore: Đã tải từ bộ nhớ phiên hiện tại');
      console.log(`[PLAY] Số lượng câu hỏi đọc được: ${norm.length}`);
      console.log('[PLAY] Nạp vào game thành công.');
      return {
        questions: norm,
        resolvedSet: { ...targetSet, questions: norm, questionCount: norm.length },
      };
    }
  }

  // Step 2: Try teachers/{ownerId}/questionSets/{setId}
  if (ownerId) {
    try {
      const snap = await getDoc(doc(db, 'teachers', ownerId, 'questionSets', setId));
      if (snap.exists()) {
        const data = snap.data();
        if (Array.isArray(data.questions) && data.questions.length > 0) {
          const norm = data.questions.map((q: any, idx: number) => normalizeQuestion(q, idx, setId));
          console.log(`[PLAY] Kết quả đọc Firestore: Tìm thấy tại teachers/${ownerId}/questionSets/${setId}`);
          console.log(`[PLAY] Số lượng câu hỏi đọc được: ${norm.length}`);
          console.log('[PLAY] Nạp vào game thành công.');
          const finalSet: QuestionSet = targetSet
            ? { ...targetSet, questions: norm, questionCount: norm.length }
            : {
                id: setId,
                name: data.title || data.name || setTitle,
                title: data.title || data.name || setTitle,
                description: data.description || '',
                subject: data.subject || 'Tổng Hợp',
                grade: data.grade || '',
                questionCount: norm.length,
                visibility: data.visibility || 'private',
                shareCode: data.shareCode || shareCode,
                ownerId: data.ownerId || ownerId,
                ownerName: data.ownerName || 'Giáo viên',
                createdAt: data.createdAt || '',
                updatedAt: data.updatedAt || '',
                questions: norm,
              };
          return { questions: norm, resolvedSet: finalSet };
        }
      }
    } catch (err: any) {
      console.warn(`[PLAY] Lỗi khi đọc teachers/${ownerId}/questionSets/${setId}:`, err.message);
      if (err?.code === 'permission-denied') {
        throw new Error('PERMISSION_DENIED');
      }
    }
  }

  // Step 3: Try teachers/{currentUid}/questionSets/{setId} if different from ownerId
  const currentUid = auth.currentUser?.uid;
  if (currentUid && currentUid !== ownerId) {
    try {
      const snap = await getDoc(doc(db, 'teachers', currentUid, 'questionSets', setId));
      if (snap.exists()) {
        const data = snap.data();
        if (Array.isArray(data.questions) && data.questions.length > 0) {
          const norm = data.questions.map((q: any, idx: number) => normalizeQuestion(q, idx, setId));
          console.log(`[PLAY] Kết quả đọc Firestore: Tìm thấy tại teachers/${currentUid}/questionSets/${setId}`);
          console.log(`[PLAY] Số lượng câu hỏi đọc được: ${norm.length}`);
          console.log('[PLAY] Nạp vào game thành công.');
          const finalSet: QuestionSet = targetSet
            ? { ...targetSet, questions: norm, questionCount: norm.length }
            : {
                id: setId,
                name: data.title || data.name || setTitle,
                title: data.title || data.name || setTitle,
                description: data.description || '',
                subject: data.subject || 'Tổng Hợp',
                grade: data.grade || '',
                questionCount: norm.length,
                visibility: data.visibility || 'private',
                shareCode: data.shareCode || shareCode,
                ownerId: data.ownerId || currentUid,
                ownerName: data.ownerName || 'Giáo viên',
                createdAt: data.createdAt || '',
                updatedAt: data.updatedAt || '',
                questions: norm,
              };
          return { questions: norm, resolvedSet: finalSet };
        }
      }
    } catch (err: any) {
      console.warn(`[PLAY] Thử teachers/${currentUid} thất bại:`, err.message);
    }
  }

  // Step 4: Try shareCodes collection (using shareCode or setId if it looks like a share code)
  const candidateShareCodes = [
    shareCode,
    targetSet?.shareCode,
    /^[A-Za-z0-9]{4,10}$/.test(setId) ? setId : '',
  ].filter(Boolean) as string[];

  for (const sc of candidateShareCodes) {
    try {
      const scSnap = await getDoc(doc(db, 'shareCodes', sc.toUpperCase().trim()));
      if (scSnap.exists()) {
        const scData = scSnap.data();
        if (Array.isArray(scData.questions) && scData.questions.length > 0) {
          const norm = scData.questions.map((q: any, idx: number) => normalizeQuestion(q, idx, setId));
          console.log(`[PLAY] Kết quả đọc Firestore: Tìm thấy qua mã chia sẻ shareCodes/${sc}`);
          console.log(`[PLAY] Số lượng câu hỏi đọc được: ${norm.length}`);
          console.log('[PLAY] Nạp vào game thành công.');
          const finalSet: QuestionSet = targetSet
            ? { ...targetSet, questions: norm, questionCount: norm.length }
            : {
                id: scData.setId || setId,
                name: scData.title || setTitle,
                title: scData.title || setTitle,
                description: '',
                subject: scData.subject || 'Tổng Hợp',
                grade: scData.grade || '',
                questionCount: norm.length,
                visibility: scData.visibility || 'shared',
                shareCode: sc.toUpperCase().trim(),
                ownerId: scData.teacherUid,
                ownerName: scData.ownerName || 'Giáo viên',
                createdAt: scData.updatedAt || '',
                updatedAt: scData.updatedAt || '',
                questions: norm,
              };
          return { questions: norm, resolvedSet: finalSet };
        }
      }
    } catch (e: any) {
      console.warn(`[PLAY] Thử shareCodes/${sc} thất bại:`, e.message);
    }
  }

  // Step 5: Try root questionSets/{setId} (Legacy or direct document)
  try {
    const rootSnap = await getDoc(doc(db, 'questionSets', setId));
    if (rootSnap.exists()) {
      const rootData = rootSnap.data();
      if (Array.isArray(rootData.questions) && rootData.questions.length > 0) {
        const norm = rootData.questions.map((q: any, idx: number) => normalizeQuestion(q, idx, setId));
        console.log(`[PLAY] Kết quả đọc Firestore: Tìm thấy tại questionSets/${setId}`);
        console.log(`[PLAY] Số lượng câu hỏi đọc được: ${norm.length}`);
        console.log('[PLAY] Nạp vào game thành công.');
        const finalSet: QuestionSet = targetSet
          ? { ...targetSet, questions: norm, questionCount: norm.length }
          : {
              id: setId,
              name: rootData.title || rootData.name || setTitle,
              title: rootData.title || rootData.name || setTitle,
              description: rootData.description || '',
              subject: rootData.subject || 'Tổng Hợp',
              grade: rootData.grade || '',
              questionCount: norm.length,
              visibility: rootData.visibility || 'shared',
              shareCode: rootData.shareCode || shareCode,
              ownerId: rootData.ownerId,
              ownerName: rootData.ownerName || 'Giáo viên',
              createdAt: rootData.createdAt || '',
              updatedAt: rootData.updatedAt || '',
              questions: norm,
            };
        return { questions: norm, resolvedSet: finalSet };
      }
    }
  } catch (err: any) {
    console.warn(`[PLAY] Lỗi khi đọc root questionSets/${setId}:`, err.message);
    if (err?.code === 'permission-denied') {
      throw new Error('PERMISSION_DENIED');
    }
  }

  // Step 6: Try publicQuestionSets/{setId}
  try {
    const pubSnap = await getDoc(doc(db, 'publicQuestionSets', setId));
    if (pubSnap.exists()) {
      const pubData = pubSnap.data();
      if (Array.isArray(pubData.questions) && pubData.questions.length > 0) {
        const norm = pubData.questions.map((q: any, idx: number) => normalizeQuestion(q, idx, setId));
        console.log(`[PLAY] Kết quả đọc Firestore: Tìm thấy tại publicQuestionSets/${setId}`);
        console.log(`[PLAY] Số lượng câu hỏi đọc được: ${norm.length}`);
        console.log('[PLAY] Nạp vào game thành công.');
        const finalSet: QuestionSet = targetSet
          ? { ...targetSet, questions: norm, questionCount: norm.length }
          : {
              id: setId,
              name: pubData.title || pubData.name || setTitle,
              title: pubData.title || pubData.name || setTitle,
              description: pubData.description || '',
              subject: pubData.subject || 'Tổng Hợp',
              grade: pubData.grade || '',
              questionCount: norm.length,
              visibility: 'public',
              shareCode: pubData.shareCode || shareCode,
              ownerId: pubData.ownerId,
              ownerName: pubData.ownerName || 'Giáo viên',
              createdAt: pubData.createdAt || '',
              updatedAt: pubData.updatedAt || '',
              questions: norm,
            };
        return { questions: norm, resolvedSet: finalSet };
      }
    }
  } catch (e: any) {
    console.warn(`[PLAY] Thử publicQuestionSets/${setId} thất bại:`, e.message);
  }

  // Step 7: Try subcollection teachers/{ownerId}/questionSets/{setId}/questions
  if (ownerId) {
    try {
      const subQSnap = await getDocs(collection(db, 'teachers', ownerId, 'questionSets', setId, 'questions'));
      if (!subQSnap.empty) {
        const list: Question[] = [];
        subQSnap.forEach((d) => {
          list.push(normalizeQuestion({ id: d.id, ...d.data() }, list.length, setId));
        });
        if (list.length > 0) {
          list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
          console.log(`[PLAY] Kết quả đọc Firestore: Tìm thấy ${list.length} câu trong subcollection questions`);
          console.log(`[PLAY] Số lượng câu hỏi đọc được: ${list.length}`);
          console.log('[PLAY] Nạp vào game thành công.');
          return {
            questions: list,
            resolvedSet: targetSet ? { ...targetSet, questions: list, questionCount: list.length } : {
              id: setId,
              name: setTitle,
              title: setTitle,
              questionCount: list.length,
              visibility: 'private',
              ownerId,
              createdAt: '',
              questions: list,
            },
          };
        }
      }
    } catch (e: any) {
      console.warn(`[PLAY] Thử subcollection questions thất bại:`, e.message);
    }
  }

  // Step 8: Try root questions collection with where('questionSetId', '==', setId)
  try {
    const qSnap = await getDocs(query(collection(db, 'questions'), where('questionSetId', '==', setId)));
    if (!qSnap.empty) {
      const list: Question[] = [];
      qSnap.forEach((d) => {
        list.push(normalizeQuestion({ id: d.id, ...d.data() }, list.length, setId));
      });
      if (list.length > 0) {
        list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        console.log(`[PLAY] Kết quả đọc Firestore: Tìm thấy ${list.length} câu trong root questions`);
        console.log(`[PLAY] Số lượng câu hỏi đọc được: ${list.length}`);
        console.log('[PLAY] Nạp vào game thành công.');
        return {
          questions: list,
          resolvedSet: targetSet ? { ...targetSet, questions: list, questionCount: list.length } : {
            id: setId,
            name: setTitle,
            title: setTitle,
            questionCount: list.length,
            visibility: 'shared',
            ownerId,
            createdAt: '',
            questions: list,
          },
        };
      }
    }
  } catch (e: any) {
    console.warn(`[PLAY] Thử root questions query thất bại:`, e.message);
  }

  // If nothing found
  console.error(`[PLAY] Không tìm thấy dữ liệu câu hỏi cho bộ: ${setId}`);
  throw new Error('QUESTIONS_EMPTY');
}

/**
 * Fetch all questions belonging to a specific QuestionSet
 * Leverages the multi-tier retrieval and normalization of loadQuestionsForGame
 */
export async function getQuestionsForSet(setId: string, teacherUid?: string): Promise<Question[]> {
  try {
    const result = await loadQuestionsForGame(setId, teacherUid);
    return result.questions;
  } catch (err: any) {
    console.warn('getQuestionsForSet fallback notice:', err.message);
    return [];
  }
}

/**
 * Fetch a question set by its 6-character shareCode (Used for student game links)
 */
export async function getQuestionSetByShareCode(shareCode: string): Promise<{ set: QuestionSet; questions: Question[] } | null> {
  const cleanedCode = shareCode.toUpperCase().trim();

  // 1. Check shareCodes/{cleanedCode}
  try {
    const snap = await getDoc(doc(db, 'shareCodes', cleanedCode));
    if (snap.exists()) {
      const data = snap.data();
      const rawQuestions = Array.isArray(data.questions) ? data.questions : [];
      const questions: Question[] = rawQuestions.map((q: any, idx: number) => normalizeQuestion(q, idx, data.setId || snap.id));
      const set: QuestionSet = {
        id: data.setId || snap.id,
        name: data.title || 'Bộ câu hỏi',
        title: data.title || 'Bộ câu hỏi',
        description: data.description || '',
        subject: data.subject || 'Tổng Hợp',
        grade: data.grade || '',
        questionCount: questions.length,
        visibility: data.visibility || 'shared',
        shareCode: cleanedCode,
        ownerId: data.teacherUid,
        ownerName: data.ownerName || 'Giáo viên',
        createdAt: data.createdAt || '',
        updatedAt: data.updatedAt || '',
        questions: questions,
      };
      return { set, questions };
    }
  } catch (err) {
    console.warn('ShareCode lookup notice:', err);
  }

  // 2. Fallback to legacy questionSets collection
  try {
    const q = query(
      collection(db, 'questionSets'),
      where('shareCode', '==', cleanedCode)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const docSnap = snap.docs[0];
      const data = docSnap.data();
      const rawQuestions = Array.isArray(data.questions) ? data.questions : [];
      let questions = rawQuestions.map((q: any, idx: number) => normalizeQuestion(q, idx, docSnap.id));
      if (questions.length === 0) {
        questions = await getQuestionsForSet(docSnap.id, data.ownerId);
      }
      const set: QuestionSet = {
        id: docSnap.id,
        name: data.title || data.name || 'Bộ câu hỏi',
        title: data.title || data.name || 'Bộ câu hỏi',
        description: data.description || '',
        subject: data.subject || 'Tổng Hợp',
        grade: data.grade || '',
        questionCount: data.questionCount || questions.length,
        visibility: data.visibility || 'shared',
        shareCode: data.shareCode || cleanedCode,
        ownerId: data.ownerId,
        ownerName: data.ownerName || 'Giáo viên',
        createdAt: data.createdAt || '',
        updatedAt: data.updatedAt || '',
        questions: questions,
      };
      return { set, questions };
    }
  } catch (err) {
    console.warn('Legacy shareCode lookup notice:', err);
  }

  return null;
}

/**
 * Fetch a question set and its questions by ID
 */
export async function getQuestionSetById(setId: string, teacherUid?: string): Promise<{ set: QuestionSet; questions: Question[] } | null> {
  try {
    const res = await loadQuestionsForGame(setId, teacherUid);
    return { set: res.resolvedSet, questions: res.questions };
  } catch (err: any) {
    console.warn('getQuestionSetById notice:', err.message);
    return null;
  }
}

/**
 * Save / Create a new QuestionSet under teachers/{uid}/questionSets/{questionSetId}
 */
export async function createQuestionSetInDb(
  teacher: TeacherUser,
  meta: {
    title: string;
    description?: string;
    subject?: string;
    grade?: string;
    visibility?: QuestionSetVisibility;
  },
  questions: Question[]
): Promise<string> {
  const setId = `qs_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();
  const shareCode = generateShareCode();
  const visibility = meta.visibility || 'private';

  const normalizedQuestions: Question[] = questions.map((q, idx) => {
    const rawOptions = q.options && q.options.length > 0
      ? q.options.slice(0, 4).map((o) => String(o || ''))
      : ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'];
    while (rawOptions.length < 4) {
      rawOptions.push(`Phương án ${['A', 'B', 'C', 'D'][rawOptions.length]}`);
    }
    let finalAnswer: string | number;
    if (q.type === 'SHORT_ANSWER') {
      finalAnswer = String(q.correctAnswer ?? '').trim();
    } else {
      finalAnswer = resolveCorrectAnswer(q.correctAnswer, rawOptions, 'MULTIPLE_CHOICE').letter;
    }

    return {
      id: q.id || `q_${setId}_${idx + 1}`,
      questionSetId: setId,
      ownerId: teacher.uid,
      order: idx + 1,
      type: q.type || 'MULTIPLE_CHOICE',
      question: (q.question || `Câu hỏi ${idx + 1}`).trim(),
      options: rawOptions,
      correctAnswer: finalAnswer,
      explanation: (q.explanation || '').trim(),
      imageUrl: (q.imageUrl || '').trim(),
      points: Number(q.points) || 20,
      subject: (q.subject || meta.subject || 'Tổng Hợp').trim(),
      visibility: visibility,
    };
  });

  const setData = {
    id: setId,
    ownerId: teacher.uid,
    ownerName: teacher.name,
    title: meta.title.trim() || 'Bộ câu hỏi mới',
    description: (meta.description || '').trim(),
    subject: (meta.subject || 'Tổng Hợp').trim(),
    grade: (meta.grade || 'Tất cả khối').trim(),
    questionCount: normalizedQuestions.length,
    visibility: visibility,
    shareCode: shareCode,
    createdAt: now,
    updatedAt: now,
    questions: normalizedQuestions,
  };

  const path = `teachers/${teacher.uid}/questionSets/${setId}`;
  try {
    // 1. Primary write: teachers/{uid}/questionSets/{setId}
    await setDoc(doc(db, 'teachers', teacher.uid, 'questionSets', setId), setData);

    // 2. Register share code for student PIN game join
    try {
      await setDoc(doc(db, 'shareCodes', shareCode), {
        teacherUid: teacher.uid,
        setId,
        shareCode,
        title: setData.title,
        ownerName: setData.ownerName,
        subject: setData.subject,
        grade: setData.grade,
        visibility: setData.visibility,
        questionCount: normalizedQuestions.length,
        questions: normalizedQuestions,
        updatedAt: now,
      });
    } catch (scErr) {
      console.warn('Share code registration notice:', scErr);
    }

    // 3. Register public question set if public
    if (visibility === 'public') {
      try {
        await setDoc(doc(db, 'publicQuestionSets', setId), setData);
      } catch (pubErr) {
        console.warn('Public question set registration notice:', pubErr);
      }
    }

    return setId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Update an existing QuestionSet under teachers/{uid}/questionSets/{setId}
 */
export async function updateQuestionSetInDb(
  teacherUid: string,
  setId: string,
  meta: {
    title: string;
    description?: string;
    subject?: string;
    grade?: string;
    visibility?: QuestionSetVisibility;
    shareCode?: string;
  },
  questions: Question[]
): Promise<void> {
  const now = new Date().toISOString();
  const visibility = meta.visibility || 'private';
  const shareCode = meta.shareCode || generateShareCode();

  const normalizedQuestions: Question[] = questions.map((q, idx) => {
    const rawOptions = q.options && q.options.length > 0
      ? q.options.slice(0, 4).map((o) => String(o || ''))
      : ['Phương án A', 'Phương án B', 'Phương án C', 'Phương án D'];
    while (rawOptions.length < 4) {
      rawOptions.push(`Phương án ${['A', 'B', 'C', 'D'][rawOptions.length]}`);
    }
    let finalAnswer: string | number;
    if (q.type === 'SHORT_ANSWER') {
      finalAnswer = String(q.correctAnswer ?? '').trim();
    } else {
      finalAnswer = resolveCorrectAnswer(q.correctAnswer, rawOptions, 'MULTIPLE_CHOICE').letter;
    }

    return {
      id: q.id || `q_${setId}_${idx + 1}`,
      questionSetId: setId,
      ownerId: teacherUid,
      order: idx + 1,
      type: q.type || 'MULTIPLE_CHOICE',
      question: (q.question || `Câu hỏi ${idx + 1}`).trim(),
      options: rawOptions,
      correctAnswer: finalAnswer,
      explanation: (q.explanation || '').trim(),
      imageUrl: (q.imageUrl || '').trim(),
      points: Number(q.points) || 20,
      subject: (q.subject || meta.subject || 'Tổng Hợp').trim(),
      visibility: visibility,
    };
  });

  const updateData = {
    ownerId: teacherUid,
    title: meta.title.trim(),
    description: (meta.description || '').trim(),
    subject: (meta.subject || 'Tổng Hợp').trim(),
    grade: (meta.grade || 'Tất cả khối').trim(),
    questionCount: normalizedQuestions.length,
    visibility: visibility,
    shareCode: shareCode,
    questions: normalizedQuestions,
    updatedAt: now,
  };

  const path = `teachers/${teacherUid}/questionSets/${setId}`;
  try {
    // 1. Update in teachers/{uid}/questionSets/{setId}
    await setDoc(doc(db, 'teachers', teacherUid, 'questionSets', setId), updateData, { merge: true });

    // 2. Update shareCodes
    try {
      await setDoc(doc(db, 'shareCodes', shareCode), {
        teacherUid,
        setId,
        shareCode,
        title: updateData.title,
        subject: updateData.subject,
        grade: updateData.grade,
        visibility: updateData.visibility,
        questionCount: normalizedQuestions.length,
        questions: normalizedQuestions,
        updatedAt: now,
      }, { merge: true });
    } catch (e) {
      // Ignore
    }

    // 3. Update or delete from publicQuestionSets
    if (visibility === 'public') {
      try {
        await setDoc(doc(db, 'publicQuestionSets', setId), { id: setId, ...updateData }, { merge: true });
      } catch (e) {
        // Ignore
      }
    } else {
      try {
        await deleteDoc(doc(db, 'publicQuestionSets', setId));
      } catch (e) {
        // Ignore
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Delete a QuestionSet from teachers/{uid}/questionSets/{setId} and shared indexes
 */
export async function deleteQuestionSetFromDb(setId: string, teacherUid?: string, shareCode?: string): Promise<void> {
  const uid = teacherUid || auth.currentUser?.uid;
  const path = uid ? `teachers/${uid}/questionSets/${setId}` : `questionSets/${setId}`;

  try {
    // 1. Delete from teacher's subcollection
    if (uid) {
      await deleteDoc(doc(db, 'teachers', uid, 'questionSets', setId));
    }

    // 2. Delete shareCode index
    if (shareCode) {
      try {
        await deleteDoc(doc(db, 'shareCodes', shareCode));
      } catch (e) {
        // Ignore
      }
    }

    // 3. Delete from public library index
    try {
      await deleteDoc(doc(db, 'publicQuestionSets', setId));
    } catch (e) {
      // Ignore
    }

    // 4. Delete legacy document if present
    try {
      await deleteDoc(doc(db, 'questionSets', setId));
    } catch (e) {
      // Ignore
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/**
 * Copy a question set (e.g. from public library or shared set) to current teacher's private account
 */
export async function copyQuestionSetToMyAccount(
  sourceSetId: string,
  currentTeacher: TeacherUser
): Promise<string> {
  const source = await getQuestionSetById(sourceSetId);
  if (!source) {
    throw new Error('Không tìm thấy bộ câu hỏi nguồn để sao chép.');
  }

  const newTitle = `${source.set.name} (Bản sao)`;
  const newSetId = await createQuestionSetInDb(
    currentTeacher,
    {
      title: newTitle,
      description: source.set.description || '',
      subject: source.set.subject || 'Tổng Hợp',
      grade: source.set.grade || 'Tất cả khối',
      visibility: 'private', // Default copy to private for teacher
    },
    source.questions
  );

  return newSetId;
}

