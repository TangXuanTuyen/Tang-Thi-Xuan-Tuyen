/*!
 * Santa's Reindeer Race – Cuộc đua Tuần lộc Giáng sinh (gọi tên học sinh)
 * Một file duy nhất, không phụ thuộc thư viện (chỉ cần Internet khi tải file Excel).
 *
 *   <div id="game" style="width:100%"></div>      (mặc định tỉ lệ 16:9; hoặc đặt options.height)
 *   (nạp santa-race.js bằng thẻ script) rồi gọi:
 *     const game = SantaRace.mount('#game', {
 *       students: ['An','Bình','Chi'],   // tuỳ chọn; bỏ trống = người dùng tự nhập
 *       lang: 'en',                      // 'en' (mặc định) hoặc 'vi'
 *       lanes: 5,                        // 4–6 tuần lộc
 *       noRepeat: true,                  // không gọi lại người đã gọi
 *       hideList: false,                 // true = ẩn nút danh sách
 *       height: '100vh',                 // tuỳ chọn; bỏ trống = tự theo tỉ lệ 16:9
 *       storageKey: 'santa-race-v2',     // khoá localStorage (đổi nếu nhúng nhiều game)
 *       onWinner: r => console.log(r)    // {name,index,calledCount,total}
 *       // Chế độ tích hợp với web chủ (danh sách do web chủ quản lý):
 *       // getPool: () => ['An','Bình'],  getTotal: () => 30,  isMuted: () => false
 *       // onWinner nhận {name,index} (index = vị trí trong getPool); sau khi xử lý xong gọi game.refresh()
 *     });
 *     // game.start() | game.reset() | game.setStudents([...]) | game.getCalled() | game.destroy()
 */
(function(global){
"use strict";
const CSS=".srr{--red:#d62839;--green:#1b7a4b;--gold:#ffcf4a}\n.srr *{box-sizing:border-box;margin:0;padding:0}\n.srr,.srr{overflow:hidden}\n.srr{\n  font-family:\"Baloo 2\",\"Fredoka\",\"Nunito\",\"Arial Rounded MT Bold\",ui-rounded,system-ui,-apple-system,\"Segoe UI\",sans-serif;\n  color:#fff;background:linear-gradient(180deg,#0b1d5e,#2a3b9e 60%,#8a5bc7);user-select:none;\n}\n.srr button{font-family:inherit;cursor:pointer;border:0}\n.srr .stage{position:absolute;left:0;top:0;width:1600px;height:900px;transform-origin:0 0;overflow:hidden;background:#0b1d5e}\n.srr .bgsvg{position:absolute;left:0;top:0;width:1600px;height:900px;pointer-events:none}\n.srr .racers{position:absolute;inset:0;pointer-events:none}\n.srr .vignette{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 55% 48%,transparent 52%,rgba(8,12,60,.5) 100%)}\n.srr .stage:not(.racing) .tw{animation:srr-twinkle 2.2s ease-in-out infinite alternate}\n@keyframes srr-twinkle{from{opacity:.25}to{opacity:1}}\n.srr .stage:not(.racing) .bl{animation:srr-blink2 1.1s ease-in-out infinite alternate}\n@keyframes srr-blink2{from{opacity:.35}to{opacity:1}}\n.srr .bokeh{position:absolute;inset:0;pointer-events:none}\n.srr .racing .bokeh{display:none}\n.srr .bokeh i{position:absolute;border-radius:50%;animation:srr-bk 4s ease-in-out infinite alternate}\n@keyframes srr-bk{from{opacity:.15;transform:scale(.8)}to{opacity:.6;transform:scale(1.15)}}\n.srr /* ---- racers ---- */\n.racer{position:absolute;left:0;top:0;width:480px;height:210px;transform-origin:240px 210px;will-change:transform}\n.srr .racer svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}\n.srr .rig{position:absolute;inset:0;transform-origin:50% 100%}\n.srr .racer.running .rig{animation:srr-bob .26s ease-in-out infinite alternate}\n@keyframes srr-bob{from{transform:translateY(0) rotate(-.6deg)}to{transform:translateY(-7px) rotate(.8deg)}}\n.srr .racer svg.dA{transform-origin:292px 190px}\n.srr .racer svg.dB{transform-origin:348px 170px}\n.srr .racer svg.dC{transform-origin:406px 150px}\n.srr .racer svg.sa{transform-origin:137px 62px}\n.srr .racer.running .dA{animation:srr-gal .22s ease-in-out infinite alternate}\n.srr .racer.running .dB{animation:srr-gal .22s .08s ease-in-out infinite alternate}\n.srr .racer.running .dC{animation:srr-gal .22s .15s ease-in-out infinite alternate}\n@keyframes srr-gal{from{transform:translateY(0) rotate(-3deg)}to{transform:translateY(-9px) rotate(3.5deg)}}\n.srr .racer.running .sa{animation:srr-wave .3s ease-in-out infinite alternate}\n@keyframes srr-wave{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}\n.srr .tag{\n  position:absolute;left:50%;top:-78px;transform:translateX(-50%) scale(var(--ts,1));transform-origin:50% 100%;\n  font-size:22px;font-weight:900;background:var(--c);padding:0 16px;border-radius:99px;color:#fff;white-space:nowrap;background-image:linear-gradient(rgba(255,255,255,.35),transparent 55%);\n  border:3px solid rgba(255,255,255,.9);box-shadow:0 4px 10px rgba(0,0,0,.35);text-shadow:0 1px 2px rgba(0,0,0,.4);\n}\n.srr .gift{position:absolute;left:46%;top:-150px;font-size:96px;display:none;transform-origin:50% 100%;filter:drop-shadow(0 6px 8px rgba(0,0,0,.4))}\n.srr .racer.winner{filter:drop-shadow(0 0 22px #ffe27a) drop-shadow(0 0 40px rgba(255,200,80,.7))}\n.srr .racer.winner .gift{display:none}\n.srr .racer.winner .tag{font-size:30px;animation:srr-pop .5s cubic-bezier(.3,1.8,.5,1) both;background:linear-gradient(#ff5468,#c3142b)}\n@keyframes srr-pop{from{transform:scale(0)}to{transform:scale(1)}}\n.srr /* ---- title sign ---- */\n.sign{\n  position:absolute;left:210px;top:56px;width:780px;height:226px;border-radius:52px;transform:rotate(-1.2deg);\n  background:repeating-linear-gradient(94deg,rgba(80,40,10,.12) 0 2px,transparent 2px 26px),linear-gradient(180deg,#e3a45c,#c07a38 55%,#a05f28);\n  border:9px solid #8a4a1f;box-shadow:inset 0 5px 0 rgba(255,255,255,.35),0 16px 30px rgba(0,0,0,.45);\n  text-align:center;\n}\n.srr .sign::before{\n  content:\"\";position:absolute;left:-14px;right:-14px;top:-30px;height:50px;border-radius:40px 40px 14px 14px;\n  background:radial-gradient(circle at 8% 90%,#fff 24px,transparent 25px),radial-gradient(circle at 24% 80%,#fff 30px,transparent 31px),radial-gradient(circle at 46% 90%,#fff 26px,transparent 27px),radial-gradient(circle at 68% 80%,#fff 32px,transparent 33px),radial-gradient(circle at 90% 90%,#fff 26px,transparent 27px),linear-gradient(#fff,#f1f6ff);\n  filter:drop-shadow(0 3px 2px rgba(0,0,0,.25));\n}\n.srr .sign .hat{position:absolute;left:-44px;top:-74px;width:120px;transform:rotate(-14deg)}\n.srr .sign .holly{position:absolute;right:-26px;top:-48px;width:120px}\n.srr .sign .t1,.srr .sign .t2{font-weight:900;-webkit-text-stroke:9px #fff;paint-order:stroke fill;letter-spacing:1px;white-space:nowrap}\n.srr .sign{padding-top:26px}\n.srr .sign .t1{font-size:88px;line-height:.95;color:#e41e2f;text-shadow:0 6px 0 #8d1220;margin-top:2px}\n.srr .sign .t2{font-size:68px;line-height:.9;color:#1fa24a;text-shadow:0 6px 0 #0f5f2b;margin-top:-2px}\n.srr .sign .st{position:absolute;color:#ffd34d;text-shadow:0 2px 0 #c88a00;font-size:44px}\n.srr .sign .ribbon{\n  position:absolute;left:96px;right:96px;bottom:-40px;height:62px;line-height:62px;border-radius:30px;transform:rotate(-1.6deg);\n  background:linear-gradient(#f6e0ae,#e6c283);font-size:30px;font-weight:800;color:#6b3d17;white-space:nowrap;\n  \n}\n.srr /* ---- next student ---- */\n.next{\n  position:absolute;left:1130px;top:36px;width:420px;height:184px;border-radius:50px;\n  background:linear-gradient(180deg,#fff6dc,#f3deb0);border:11px solid #c4813a;\n  box-shadow:inset 0 6px 0 rgba(255,255,255,.7),inset 0 0 0 3px #efc382,0 14px 26px rgba(0,0,0,.45);\n}\n.srr .next .gi{position:absolute;left:-30px;top:-36px;font-size:92px;line-height:1;filter:drop-shadow(0 6px 6px rgba(0,0,0,.35))}\n.srr .next .lbl{position:absolute;left:78px;right:16px;top:8px;font-size:34px;font-weight:900;color:#3b2412;border-bottom:2px solid rgba(0,0,0,.12);white-space:nowrap}\n.srr .next .val{\n  position:absolute;left:14px;right:14px;top:58px;bottom:6px;display:flex;align-items:center;justify-content:center;\n  font-size:92px;font-weight:900;color:#8a4f22;line-height:1;text-align:center;text-shadow:0 3px 0 rgba(255,255,255,.6);overflow:hidden;\n}\n.srr .next .val.pop{animation:srr-pop2 .7s cubic-bezier(.2,1.6,.4,1)}\n@keyframes srr-pop2{from{transform:scale(.2);opacity:0}to{transform:scale(1);opacity:1}}\n.srr /* ---- call button ---- */\n.callbtn{\n  position:absolute;left:1270px;top:746px;width:330px;height:124px;border-radius:70px;display:flex;align-items:center;gap:20px;padding:0 30px 0 40px;\n  background:linear-gradient(#ff8a9b,#ee3556 50%,#c91a40);color:#fff;font-size:36px;font-weight:900;line-height:1.05;text-align:left;\n  border:5px solid #ffc0cb;box-shadow:0 9px 0 #9c1230,0 20px 28px rgba(0,0,0,.45),inset 0 6px 0 rgba(255,255,255,.4);\n  text-shadow:0 3px 0 rgba(0,0,0,.25);transition:transform .12s,filter .12s;\n}\n.srr .callbtn i{flex:none;width:0;height:0;border-left:48px solid #fff;border-top:32px solid transparent;border-bottom:32px solid transparent;filter:drop-shadow(0 3px 0 rgba(0,0,0,.2))}\n.srr .callbtn:not(:disabled){animation:srr-pulseBtn 1.5s ease-in-out infinite}\n@keyframes srr-pulseBtn{0%,100%{box-shadow:0 9px 0 #9c1230,0 20px 28px rgba(0,0,0,.45),inset 0 6px 0 rgba(255,255,255,.4),0 0 0 rgba(255,120,150,0)}50%{box-shadow:0 9px 0 #9c1230,0 20px 28px rgba(0,0,0,.45),inset 0 6px 0 rgba(255,255,255,.4),0 0 40px rgba(255,120,150,.9)}}\n.srr .callbtn:hover:not(:disabled){transform:translateY(-3px) scale(1.03)}\n.srr .callbtn:active:not(:disabled){transform:translateY(5px);box-shadow:0 3px 0 #9c1230,inset 0 6px 0 rgba(255,255,255,.4)}\n.srr .callbtn:disabled{filter:grayscale(.7) brightness(.85);cursor:not-allowed;animation:none}\n.srr .callbtn .hl{position:absolute;right:-8px;top:-34px;width:84px;pointer-events:none}\n.srr /* ---- tools ---- */\n.tools{position:absolute;left:22px;top:846px;display:flex;gap:10px;align-items:center}\n.srr .pill{\n  background:rgba(20,30,90,.55);color:#fff;padding:9px 20px;border-radius:999px;box-shadow:inset 0 3px 0 rgba(255,255,255,.3),0 4px 10px rgba(0,0,0,.3);\n  font-weight:800;font-size:19px;border:2px solid rgba(255,255,255,.4);transition:.15s;white-space:nowrap;\n}\n.srr .pill:hover{background:rgba(60,80,170,.75);transform:translateY(-1px)}\n.srr .counter{color:#ffe27a;font-weight:900;font-size:19px;padding:0 6px;text-shadow:0 2px 4px rgba(0,0,0,.6);white-space:nowrap}\n.srr .history{position:absolute;left:640px;width:600px;top:846px;display:flex;gap:8px;overflow-x:auto;padding:2px;scrollbar-width:none}\n.srr .chip{flex:none;background:rgba(20,30,90,.55);border:2px solid rgba(255,255,255,.35);border-radius:999px;padding:4px 14px;font-weight:800;font-size:18px}\n.srr .chip b{color:#ffe27a;margin-right:6px}\n.srr .muted{opacity:.85;font-weight:700;font-size:18px;text-shadow:0 2px 4px rgba(0,0,0,.6)}\n.srr /* ---- banner ---- */\n.banner{position:absolute;left:0;right:0;top:300px;height:220px;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:20}\n.srr .banner span{\n  font-size:190px;font-weight:900;letter-spacing:3px;color:#fff;-webkit-text-stroke:12px #c4162a;paint-order:stroke fill;\n  text-shadow:0 12px 0 #7d0c1b,0 0 50px rgba(255,255,255,.75);animation:srr-bannerPop .9s cubic-bezier(.2,1.6,.4,1) both;white-space:nowrap;\n}\n.srr .banner.long span{font-size:140px}\n.srr .banner.go span{color:#ffd34d}\n@keyframes srr-bannerPop{0%{transform:scale(.2) rotate(-8deg);opacity:0}60%{opacity:1}100%{transform:scale(1) rotate(0)}}\n.srr .banner.fade span{animation:srr-bannerOut .6s forwards}\n@keyframes srr-bannerOut{to{transform:scale(1.6);opacity:0}}\n.srr /* ---- fx ---- */\ncanvas.fx{position:absolute;left:0;top:0;pointer-events:none;z-index:40}\n.srr /* ---- modals ---- */\n.overlay{position:fixed;inset:0;z-index:30;display:none;align-items:center;justify-content:center;background:rgba(5,10,40,.75);backdrop-filter:blur(5px)}\n.srr .overlay.show{display:flex}\n.srr .panel{\n  width:min(560px,92vw);max-height:90vh;overflow:auto;border-radius:40px;padding:26px;color:#12263f;\n  background:linear-gradient(180deg,#fff,#eef7ff);border:8px solid #fff;box-shadow:0 0 0 7px #d62839,0 24px 60px rgba(0,0,0,.6);\n}\n.srr .panel h2{font-size:26px;margin-bottom:4px;color:#b3162a}\n.srr .panel p.hint{font-size:15px;color:#456;margin-bottom:10px}\n.srr .panel textarea{width:100%;height:230px;border-radius:20px;border:3px solid #9cc3e6;padding:12px;font-size:16px;line-height:1.5;font-family:inherit;resize:vertical;color:#12263f}\n.srr .row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:12px}\n.srr .btn{padding:10px 22px;border-radius:999px;font-weight:900;font-size:16px;color:#fff;background:var(--green);border-bottom:4px solid #0f4d30}\n.srr .btn.red{background:var(--red);border-bottom-color:#7d0c1b}\n.srr .btn.gray{background:#6b7f99;border-bottom-color:#43546b}\n.srr .btn:active{transform:translateY(2px)}\n.srr .panel label{font-weight:800;font-size:15px}\n.srr .panel select{padding:6px 10px;border-radius:8px;border:2px solid #9cc3e6;font-weight:800}\n.srr .count{font-weight:900;color:var(--green)}\n.srr .result{text-align:center;position:relative;width:min(760px,94vw)}\n.srr .bigbox{font-size:min(34vh,260px);line-height:1;cursor:pointer;display:inline-block;animation:srr-shake .5s ease-in-out infinite;filter:drop-shadow(0 0 30px rgba(255,220,100,.8))}\n.srr .bigbox.open{animation:none}\n@keyframes srr-shake{0%,100%{transform:rotate(0)}20%{transform:rotate(-9deg) scale(1.05)}40%{transform:rotate(9deg) scale(1.05)}60%{transform:rotate(-6deg)}80%{transform:rotate(6deg)}}\n.srr .hintopen{font-weight:800;color:#ffd34d;font-size:22px;animation:srr-blink 1s infinite alternate}\n@keyframes srr-blink{to{opacity:.3}}\n.srr .namecard{\n  display:none;margin:0 auto;padding:26px 30px 22px;border-radius:44px;background:linear-gradient(180deg,#fff9e0,#ffe8a3);color:#7d0c1b;\n  border:8px solid #fff;outline:7px solid #d62839;\n  box-shadow:0 0 60px rgba(255,220,100,.8),0 20px 50px rgba(0,0,0,.5);animation:srr-cardIn .8s cubic-bezier(.2,1.6,.4,1) both;\n}\n.srr .namecard small{display:block;font-size:22px;font-weight:800;color:#1b7a4b}\n.srr .namecard h1{font-size:clamp(34px,8vw,84px);line-height:1.15;margin:8px 0 10px;word-break:break-word}\n.srr .namecard .emo{font-size:44px}\n@keyframes srr-cardIn{from{transform:scale(.1) rotate(-12deg);opacity:0}to{transform:scale(1) rotate(0);opacity:1}}\n.srr .result .row{justify-content:center;margin-top:18px}\n.srr .result .callbtn{position:static;width:auto;height:80px;font-size:30px;padding:0 36px;animation:none}\n.srr .result .callbtn i{border-left-width:30px;border-top-width:20px;border-bottom-width:20px}\n.srr .toast{position:absolute;left:50%;bottom:70px;transform:translateX(-50%);background:#12263f;color:#fff;padding:10px 20px;border-radius:999px;font-weight:800;z-index:50;opacity:0;pointer-events:none;transition:.3s}\n.srr .toast.show{opacity:1}\n.srr .bokeh b{position:absolute;font-weight:400;line-height:1;animation:srr-sparkle 2.4s ease-in-out infinite}\n@keyframes srr-sparkle{0%{transform:scale(0) rotate(0);opacity:0}50%{transform:scale(1) rotate(45deg);opacity:1}100%{transform:scale(0) rotate(90deg);opacity:0}}\n.srr .stage:not(.racing) .au{animation:srr-aurora 9s ease-in-out infinite alternate}\n@keyframes srr-aurora{from{opacity:.45;transform:translateX(-30px)}to{opacity:1;transform:translateX(30px)}}\n.srr .sign{box-shadow:inset 0 5px 0 rgba(255,255,255,.35),0 0 40px rgba(255,190,90,.55),0 16px 30px rgba(0,0,0,.45)}\n.srr .next{box-shadow:inset 0 6px 0 rgba(255,255,255,.7),inset 0 0 0 3px #efc382,0 0 36px rgba(255,220,120,.55),0 14px 26px rgba(0,0,0,.45)}\n.srr .sign .t1{text-shadow:0 6px 0 #8d1220,0 0 26px rgba(255,90,110,.8)}\n.srr .sign .t2{text-shadow:0 6px 0 #0f5f2b,0 0 26px rgba(90,255,150,.7)}\n.srr .panel input[type=range]{accent-color:#d62839}\n.srr .bgsvg{will-change:transform}\n.srr .mini{position:absolute;left:560px;top:848px;width:700px;height:36px;border-radius:20px;background:rgba(15,25,90,.62);border:2px solid rgba(255,255,255,.55);opacity:0;transition:opacity .3s;box-shadow:inset 0 3px 0 rgba(255,255,255,.2),0 0 18px rgba(120,160,255,.5)}\n.srr .racing .mini{opacity:1}\n.srr .racing .history{opacity:0}\n.srr .mini b{position:absolute;top:50%;width:18px;height:18px;border-radius:50%;border:3px solid #fff;transform:translate(-50%,-50%);box-shadow:0 0 10px rgba(255,255,255,.8)}\n.srr .mini .mflag{position:absolute;right:10px;top:3px;font-size:24px;font-style:normal}\n.srr .tag.ot{animation:srr-otp .6s ease-out}\n@keyframes srr-otp{0%{filter:brightness(2)}100%{filter:brightness(1)}}\n.srr .racer.running svg.lg{animation:srr-legrun .34s infinite}\n.srr .racer.running svg.lp{animation:srr-legpair .34s infinite}\n@keyframes srr-legrun{\n  0%{transform:translateY(0) rotate(-34deg) scaleY(1);animation-timing-function:linear}\n  50%{transform:translateY(0) rotate(30deg) scaleY(1);animation-timing-function:ease-out}\n  75%{transform:translateY(-10px) rotate(2deg) scaleY(.76);animation-timing-function:ease-in}\n  100%{transform:translateY(0) rotate(-34deg) scaleY(1)}\n}\n@keyframes srr-legpair{\n  0%{transform:translateY(0) rotate(-14deg);animation-timing-function:linear}\n  50%{transform:translateY(0) rotate(12deg);animation-timing-function:ease-out}\n  75%{transform:translateY(-6px) rotate(0deg) scaleY(.9);animation-timing-function:ease-in}\n  100%{transform:translateY(0) rotate(-14deg)}\n}\n.srr .racer .boost{position:absolute;left:-170px;top:118px;width:230px;height:76px;border-radius:50%;opacity:0;transform-origin:100% 50%;pointer-events:none;\n  background:radial-gradient(ellipse at 100% 50%,rgba(255,245,170,.95),rgba(255,150,40,.75) 38%,rgba(255,80,40,0) 72%)}\n.srr .racer.turbo .boost{opacity:1;animation:srr-flame .1s infinite alternate}\n@keyframes srr-flame{from{transform:scaleX(.75) scaleY(.88)}to{transform:scaleX(1.2) scaleY(1.12)}}\n.srr .racer .tt{position:absolute;left:50%;top:-120px;font-size:34px;font-weight:900;color:#ffd34d;-webkit-text-stroke:7px #c4162a;paint-order:stroke fill;white-space:nowrap;opacity:0;transform:translateX(-50%);pointer-events:none}\n.srr .racer.turbo .tt{animation:srr-ttpop 1.4s ease-out}\n@keyframes srr-ttpop{0%{opacity:0;transform:translateX(-50%) scale(.3)}14%{opacity:1;transform:translateX(-50%) scale(calc(var(--ts,1)*1.25))}70%{opacity:1;transform:translateX(-50%) scale(var(--ts,1))}100%{opacity:0;transform:translateX(-50%) translateY(-24px) scale(var(--ts,1))}}\n.srr .zw{position:absolute;inset:0;will-change:transform}\n.srr{position:relative;width:100%;overflow:hidden;line-height:1.15;text-align:left;font-size:16px;font-weight:400;letter-spacing:normal;text-transform:none}\n";
const TEMPLATE="<div class=\"stage\" id=\"stage\">\n  <div class=\"zw\" id=\"zw\">\n  <svg class=\"bgsvg\" id=\"bg\" viewBox=\"0 0 1600 900\"></svg>\n  <svg class=\"bgsvg\" id=\"far\" viewBox=\"0 0 3200 900\" style=\"width:3200px\"></svg>\n  <svg class=\"bgsvg\" id=\"mid\" viewBox=\"0 0 3200 900\" style=\"width:3200px\"></svg>\n  <svg class=\"bgsvg\" id=\"lanesvg\" viewBox=\"0 0 6000 900\" style=\"width:6000px\"></svg>\n  <div class=\"bokeh\" id=\"bokeh\"></div>\n  <div class=\"racers\" id=\"track\"></div>\n  <svg class=\"bgsvg\" id=\"gfsvg\" viewBox=\"0 0 6000 900\" style=\"width:6000px\"><g id=\"gf\"></g></svg>\n  <svg class=\"bgsvg\" id=\"fg\" viewBox=\"0 0 1600 900\"></svg>\n  </div>\n  <div class=\"vignette\"></div>\n\n  <div class=\"sign\">\n    <svg class=\"hat\" viewBox=\"0 0 120 100\"><path d=\"M10 80 C8 30 50 0 100 30 C110 38 112 50 108 64Z\" fill=\"#e8222f\"/><path d=\"M10 80 C8 40 30 14 60 8 C30 30 24 54 30 80Z\" fill=\"#ff6a74\" opacity=\".5\"/><rect x=\"2\" y=\"62\" width=\"110\" height=\"32\" rx=\"16\" fill=\"#fff\"/><circle cx=\"106\" cy=\"30\" r=\"15\" fill=\"#fff\"/></svg>\n    <svg class=\"holly\" viewBox=\"0 0 120 90\"><path d=\"M60 50 C30 36 8 56 6 82 C34 82 54 72 60 50Z\" fill=\"#1f9a4a\"/><path d=\"M60 50 C92 26 116 48 116 72 C88 76 68 68 60 50Z\" fill=\"#168a3d\"/><circle cx=\"58\" cy=\"54\" r=\"12\" fill=\"#e0243a\"/><circle cx=\"76\" cy=\"62\" r=\"11\" fill=\"#e0243a\"/><circle cx=\"52\" cy=\"68\" r=\"10\" fill=\"#c81b30\"/><circle cx=\"55\" cy=\"50\" r=\"3\" fill=\"#fff\" opacity=\".7\"/></svg>\n    <div class=\"t1\">Santa's</div>\n    <div class=\"t2\">Reindeer Race</div>\n    <span class=\"st\" style=\"left:46px;top:20px\">\u2605</span>\n    <span class=\"st\" style=\"left:20px;top:92px;font-size:32px\">\u2605</span>\n    <span class=\"st\" style=\"right:130px;top:24px;font-size:52px\">\u2605</span>\n    <span class=\"st\" style=\"right:26px;top:80px;font-size:38px\">\u2605</span>\n    <span class=\"st\" style=\"right:70px;top:128px;font-size:28px\">\u2605</span>\n    <div class=\"ribbon\">{{tagline}}</div>\n  </div>\n\n  <div class=\"next\">\n    <div class=\"gi\">\ud83c\udf81</div>\n    <div class=\"lbl\">{{next}}</div>\n    <div class=\"val\" id=\"val\">?</div>\n  </div>\n\n  <div class=\"tools\">\n    <button class=\"pill\" id=\"btnList\">\ud83d\udccb {{list}}</button>\n    <button class=\"pill\" id=\"btnSound\">\ud83d\udd14 {{soundOn}}</button>\n    <button class=\"pill\" id=\"btnFs\">\u26f6</button>\n    <span class=\"counter\" id=\"counter\"></span>\n  </div>\n  <div class=\"history\" id=\"history\"></div>\n  <div class=\"mini\" id=\"mini\"></div>\n\n  <button class=\"callbtn\" id=\"btnStart\">\n    <svg class=\"hl\" viewBox=\"0 0 120 90\"><path d=\"M60 50 C30 36 8 56 6 82 C34 82 54 72 60 50Z\" fill=\"#1f9a4a\"/><path d=\"M60 50 C92 26 116 48 116 72 C88 76 68 68 60 50Z\" fill=\"#168a3d\"/><circle cx=\"58\" cy=\"54\" r=\"12\" fill=\"#e0243a\"/><circle cx=\"76\" cy=\"62\" r=\"11\" fill=\"#e0243a\"/></svg>\n    <i></i><span id=\"startTxt\">{{callNext}}</span>\n  </button>\n  <div class=\"banner\" id=\"banner\"></div>\n</div>\n\n<svg width=\"0\" height=\"0\" style=\"position:absolute\" aria-hidden=\"true\"><defs>\n  <linearGradient id=\"srr-shade\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".38\"/><stop offset=\".5\" stop-color=\"#fff\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\".28\"/></linearGradient>\n  <g id=\"srr-lff\"><path d=\"M96 76 L106 92 L110 104\" stroke=\"#9a5a2a\" stroke-width=\"13\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><path d=\"M110 104 l9 2\" stroke=\"#3b2412\" stroke-width=\"10\" stroke-linecap=\"round\"/></g>\n  <g id=\"srr-lfr\"><path d=\"M46 78 L40 92 L34 104\" stroke=\"#9a5a2a\" stroke-width=\"13\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><path d=\"M34 104 l-8 3\" stroke=\"#3b2412\" stroke-width=\"10\" stroke-linecap=\"round\"/></g>\n  <g id=\"srr-lnf\"><path d=\"M84 84 L92 98 L98 108\" stroke=\"#bb7433\" stroke-width=\"13\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><path d=\"M98 108 l9 2\" stroke=\"#3b2412\" stroke-width=\"10\" stroke-linecap=\"round\"/></g>\n  <g id=\"srr-lnr\"><path d=\"M50 86 L56 99 L60 109\" stroke=\"#bb7433\" stroke-width=\"13\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><path d=\"M60 109 l9 2\" stroke=\"#3b2412\" stroke-width=\"10\" stroke-linecap=\"round\"/></g>\n  <g id=\"srr-dbody\">\n    \n    \n    <ellipse cx=\"62\" cy=\"68\" rx=\"42\" ry=\"27\" fill=\"#cf853f\"/>\n    <ellipse cx=\"62\" cy=\"68\" rx=\"42\" ry=\"27\" fill=\"url(#srr-shade)\"/>\n    <ellipse cx=\"62\" cy=\"83\" rx=\"33\" ry=\"11\" fill=\"#f7dcb2\"/>\n    \n    \n    <circle cx=\"21\" cy=\"62\" r=\"11\" fill=\"#fff\"/><circle cx=\"18\" cy=\"59\" r=\"4\" fill=\"#fff\" opacity=\".8\"/>\n    <path d=\"M102 20 C94 2 104 -10 98 -24M98 2 C88 -2 86 -10 80 -12M99 -10 C106 -16 106 -22 108 -26M122 18 C120 2 130 -8 128 -22M126 0 C136 -6 138 -12 144 -14\" stroke=\"#7a4623\" stroke-width=\"7\" fill=\"none\" stroke-linecap=\"round\"/>\n    <path d=\"M102 20 C94 2 104 -10 98 -24M122 18 C120 2 130 -8 128 -22\" stroke=\"#b9824a\" stroke-width=\"2.5\" fill=\"none\" stroke-linecap=\"round\" opacity=\".7\"/>\n    <ellipse cx=\"96\" cy=\"24\" rx=\"10\" ry=\"16\" fill=\"#b8692c\" transform=\"rotate(-30 96 24)\"/><ellipse cx=\"96\" cy=\"25\" rx=\"5\" ry=\"10\" fill=\"#ffb3b9\" transform=\"rotate(-30 96 24)\"/>\n    <circle cx=\"112\" cy=\"42\" r=\"31\" fill=\"#d68f4c\"/><circle cx=\"112\" cy=\"42\" r=\"31\" fill=\"url(#srr-shade)\"/>\n    <ellipse cx=\"129\" cy=\"55\" rx=\"17\" ry=\"13\" fill=\"#f8dfb8\"/>\n    <ellipse cx=\"116\" cy=\"36\" rx=\"6.5\" ry=\"8.5\" fill=\"#2a1608\"/><circle cx=\"118.5\" cy=\"32.5\" r=\"3.2\" fill=\"#fff\"/><circle cx=\"114.5\" cy=\"39.5\" r=\"1.5\" fill=\"#fff\" opacity=\".8\"/>\n    <circle cx=\"101\" cy=\"52\" r=\"7\" fill=\"#ff8fa0\" opacity=\".65\"/><circle cx=\"122\" cy=\"56\" r=\"4.5\" fill=\"#ff8fa0\" opacity=\".5\"/>\n    <circle cx=\"142\" cy=\"51\" r=\"9.5\" fill=\"#ff2a3d\"/><circle cx=\"142\" cy=\"51\" r=\"9.5\" fill=\"url(#srr-shade)\"/><ellipse cx=\"139\" cy=\"47\" rx=\"3.6\" ry=\"2.4\" fill=\"#fff\" opacity=\".9\"/>\n    <path d=\"M130 63 q6 6 12 -1\" stroke=\"#7a3b1c\" stroke-width=\"3\" fill=\"none\" stroke-linecap=\"round\"/>\n    <path d=\"M84 60 C92 78 112 80 126 68 L130 78 C112 94 88 92 78 70Z\" fill=\"currentColor\"/>\n    <path d=\"M84 60 C92 78 112 80 126 68\" stroke=\"#fff\" stroke-width=\"4\" stroke-dasharray=\"6 8\" fill=\"none\" opacity=\".75\"/>\n    <path d=\"M110 76 l8 18 l9 -10Z\" fill=\"currentColor\"/>\n    <circle cx=\"96\" cy=\"84\" r=\"7.5\" fill=\"#ffd34d\" stroke=\"#c88a00\" stroke-width=\"2\"/><circle cx=\"94\" cy=\"82\" r=\"2.2\" fill=\"#fff\" opacity=\".9\"/>\n  </g>\n  <symbol id=\"srr-santa\" viewBox=\"0 -14 140 134\">\n    <path d=\"M18 120 C16 80 36 62 64 62 C94 62 112 80 110 120Z\" fill=\"#e8222f\"/>\n    <path d=\"M18 120 C16 80 36 62 64 62 C94 62 112 80 110 120Z\" fill=\"url(#srr-shade)\"/>\n    <rect x=\"18\" y=\"94\" width=\"92\" height=\"13\" fill=\"#2b2b2b\"/><rect x=\"56\" y=\"91\" width=\"18\" height=\"19\" rx=\"3\" fill=\"#ffd34d\"/>\n    <path d=\"M96 76 C112 66 118 48 114 32\" stroke=\"#e8222f\" stroke-width=\"24\" stroke-linecap=\"round\" fill=\"none\"/>\n    <rect x=\"100\" y=\"40\" width=\"28\" height=\"15\" rx=\"7.5\" fill=\"#fff\" transform=\"rotate(-12 114 47)\"/>\n    <circle cx=\"114\" cy=\"26\" r=\"13\" fill=\"#fff\"/><circle cx=\"110\" cy=\"22\" r=\"4\" fill=\"#fff\" opacity=\".9\"/>\n    <circle cx=\"64\" cy=\"44\" r=\"27\" fill=\"#ffdcc0\"/>\n    <path d=\"M34 48 C26 76 36 98 56 94 C62 100 70 100 76 94 C98 98 104 76 94 48 C86 64 76 68 65 68 C54 68 42 64 34 48Z\" fill=\"#fff\"/>\n    <path d=\"M36 70 C40 86 48 92 56 92M92 70 C88 86 80 92 74 92\" stroke=\"#dbe6f2\" stroke-width=\"3\" fill=\"none\" stroke-linecap=\"round\"/>\n    <ellipse cx=\"52\" cy=\"56\" rx=\"14\" ry=\"8.5\" fill=\"#fff\" transform=\"rotate(12 52 56)\"/><ellipse cx=\"76\" cy=\"56\" rx=\"14\" ry=\"8.5\" fill=\"#fff\" transform=\"rotate(-12 76 56)\"/>\n    <circle cx=\"64\" cy=\"51\" r=\"8.5\" fill=\"#ff9c8a\"/><ellipse cx=\"61\" cy=\"48\" rx=\"3\" ry=\"2\" fill=\"#fff\" opacity=\".85\"/>\n    <path d=\"M47 40 q6 -9 12 0M69 40 q6 -9 12 0\" stroke=\"#3b2412\" stroke-width=\"3.8\" fill=\"none\" stroke-linecap=\"round\"/>\n    <circle cx=\"43\" cy=\"52\" r=\"7\" fill=\"#ff8fa0\" opacity=\".7\"/><circle cx=\"85\" cy=\"52\" r=\"7\" fill=\"#ff8fa0\" opacity=\".7\"/>\n    <path d=\"M57 66 q7 11 14 0Z\" fill=\"#c1272d\"/>\n    <path d=\"M34 38 C30 4 72 -10 98 10 C108 18 110 32 104 42Z\" fill=\"#e8222f\"/>\n    <path d=\"M42 22 C54 6 70 2 84 6 C66 12 54 24 48 38Z\" fill=\"#ff7a84\" opacity=\".6\"/>\n    <rect x=\"28\" y=\"32\" width=\"80\" height=\"21\" rx=\"10.5\" fill=\"#fff\"/><rect x=\"34\" y=\"36\" width=\"40\" height=\"6\" rx=\"3\" fill=\"#eef4fb\"/>\n    <circle cx=\"102\" cy=\"10\" r=\"12\" fill=\"#fff\"/><circle cx=\"98\" cy=\"6\" r=\"4\" fill=\"#fff\" opacity=\".9\"/>\n  </symbol>\n  <symbol id=\"srr-sled\" viewBox=\"0 0 250 210\">\n    <path d=\"M14 84 C14 66 32 56 52 58 L150 58 C182 58 196 46 206 24 C214 40 216 58 208 82 C196 132 160 156 108 156 C52 156 16 134 14 84Z\" fill=\"currentColor\"/>\n    <path d=\"M14 84 C14 66 32 56 52 58 L150 58 C182 58 196 46 206 24 C214 40 216 58 208 82 C196 132 160 156 108 156 C52 156 16 134 14 84Z\" fill=\"url(#srr-shade)\"/>\n    <path d=\"M14 84 C14 66 32 56 52 58 L150 58 C182 58 196 46 206 24\" stroke=\"#c88a00\" stroke-width=\"13\" fill=\"none\" stroke-linecap=\"round\"/>\n    <path d=\"M14 84 C14 66 32 56 52 58 L150 58 C182 58 196 46 206 24\" stroke=\"#ffd95a\" stroke-width=\"9\" fill=\"none\" stroke-linecap=\"round\"/>\n    <path d=\"M206 24 C224 20 228 42 214 48\" stroke=\"#ffd95a\" stroke-width=\"8\" fill=\"none\" stroke-linecap=\"round\"/>\n    <path d=\"M28 96 C44 72 90 66 140 72\" stroke=\"#fff\" stroke-opacity=\".38\" stroke-width=\"9\" fill=\"none\" stroke-linecap=\"round\"/>\n    <polygon points=\"110,78 118,98 140,98 122,111 129,132 110,119 91,132 98,111 80,98 102,98\" fill=\"#ffd34d\" stroke=\"#e0a000\" stroke-width=\"3\" stroke-linejoin=\"round\"/>\n    <polygon points=\"58,96 62,106 74,106 64,113 68,125 58,118 48,125 52,113 42,106 54,106\" fill=\"#ffd34d\" stroke=\"#e0a000\" stroke-width=\"2\" stroke-linejoin=\"round\"/>\n    <path d=\"M70 152 L74 176M150 152 L152 178\" stroke=\"#e0a000\" stroke-width=\"7\" stroke-linecap=\"round\"/>\n    <path d=\"M24 174 C60 190 190 190 214 166 C230 152 232 134 220 126\" stroke=\"#c88a00\" stroke-width=\"12\" fill=\"none\" stroke-linecap=\"round\"/>\n    <path d=\"M24 174 C60 190 190 190 214 166 C230 152 232 134 220 126\" stroke=\"#ffe27a\" stroke-width=\"8\" fill=\"none\" stroke-linecap=\"round\"/>\n  </symbol>\n</defs></svg>\n\n<canvas class=\"fx\" id=\"fx\"></canvas>\n\n<div class=\"overlay\" id=\"listModal\">\n  <div class=\"panel\">\n    <h2>\ud83d\udccb {{listTitle}}</h2>\n    <p class=\"hint\">{{listHint}}</p>\n    <textarea id=\"names\" placeholder=\"Nguy\u1ec5n V\u0103n An&#10;Tr\u1ea7n Th\u1ecb B\u00ecnh&#10;...\"></textarea>\n    <div class=\"row\">\n      <input type=\"file\" id=\"file\" accept=\".xlsx,.xls,.csv,.txt\" hidden>\n      <button class=\"btn gray\" id=\"btnFile\">\ud83d\udcc2 {{upload}}</button>\n      <span class=\"count\" id=\"nameCount\"></span>\n    </div>\n    <div class=\"row\">\n      <label>{{duration}} <input type=\"range\" id=\"dur\" min=\"6\" max=\"40\" step=\"1\" value=\"12\" style=\"vertical-align:middle;width:170px\"> <b id=\"durVal\">12</b></label>\n    </div>\n    <div class=\"row\">\n      <label>{{lanes}}\n        <select id=\"lanes\"><option>3</option><option>4</option><option selected>5</option><option>6</option></select>\n      </label>\n      <label><input type=\"checkbox\" id=\"norepeat\" checked> {{noRepeat}}</label>\n    </div>\n    <div class=\"row\">\n      <button class=\"btn\" id=\"btnSave\">\u2714 {{save}}</button>\n      <button class=\"btn red\" id=\"btnReset\">\u21ba {{reset}}</button>\n      <button class=\"btn gray\" id=\"btnClose\">{{close}}</button>\n    </div>\n  </div>\n</div>\n\n<div class=\"overlay\" id=\"resultModal\">\n  <div class=\"result\">\n    <div class=\"namecard\" id=\"namecard\" style=\"display:none\">\n      <small>\ud83c\udf85 {{santaCalls}} \ud83c\udf85</small>\n      <h1 id=\"winName\"></h1>\n      <div class=\"emo\">\ud83c\udf89\ud83c\udf84\ud83c\udf81\ud83d\udd14</div>\n    </div>\n    <div class=\"row\" id=\"resultBtns\" style=\"display:none\">\n      <button class=\"callbtn\" id=\"btnNext\"><i></i><span>{{callNext}}</span></button>\n      <button class=\"pill\" id=\"btnCloseRes\">{{close}}</button>\n    </div>\n  </div>\n</div>\n<div class=\"toast\" id=\"toast\"></div>";
function injectCSS(t){ const s=document.createElement("style"); s.textContent=CSS; t.appendChild(s); }
const LANG={
  en:{tagline:"Let's find our Christmas Star!",next:"Next Student:",callNext:"Call Next<br>Student",list:"Setup",duration:"Race time:",sec:"s",soundOn:"Sound: On",soundOff:"Sound: Off",
    left:(n,t)=>`🎁 ${n}/${t} left`,none:"No student called yet — press “Call Next Student”",
    ready:"READY...",set:"SET...",go:"GO!",great:"THE GREAT RACE!",photo:"PHOTO FINISH!",
    listTitle:"Setup",listHint:"One student per line. Paste from Word/Excel or upload .xlsx, .xls, .csv, .txt (the column with names is used).",
    upload:"Upload Excel / CSV",lanes:"Students per race:",noRepeat:"Don't call the same student twice",save:"Save & use",reset:"Reset called list",close:"Close",
    tapGift:"Tap the gift to open!",santaCalls:"Santa calls",again:"Call Next<br>Student",allDone:"ALL CALLED",
    count:n=>`${n} students`,toastEmpty:"Please enter the student list first!",toastAll:"🎉 Everyone has been called! Press “Reset called list” to play again.",
    saved:n=>`Saved ${n} students 🎄`,resetOk:"Called list reset ↺",listEmpty:"The list is empty!",fileNone:"No names found in file",fileRead:n=>`Read ${n} names`,fileErr:"Could not read the file",xlsErr:"Could not load the Excel library (Internet needed)"},
  vi:{tagline:"Cùng tìm ngôi sao Giáng sinh!",next:"Học sinh tiếp theo:",callNext:"Gọi tên<br>bạn tiếp",list:"Cài đặt",duration:"Thời gian đua:",sec:"giây",soundOn:"Âm thanh: Bật",soundOff:"Âm thanh: Tắt",
    left:(n,t)=>`🎁 Còn ${n}/${t} học sinh`,none:"Chưa gọi học sinh nào — bấm “Gọi học sinh tiếp theo”",
    ready:"READY...",set:"SET...",go:"GO!",great:"THE GREAT RACE!",photo:"PHOTO FINISH!",
    listTitle:"Cài đặt & danh sách",listHint:"Mỗi dòng một học sinh. Có thể dán từ Word/Excel hoặc tải file .xlsx, .xls, .csv, .txt (lấy cột chứa tên).",
    upload:"Tải Excel / CSV",lanes:"Số học sinh mỗi lượt đua:",noRepeat:"Không gọi lại học sinh đã gọi",save:"Lưu & dùng",reset:"Làm mới lượt gọi",close:"Đóng",
    tapGift:"Chạm vào món quà để mở!",santaCalls:"Ông già Noel gọi tên",again:"Gọi tên<br>bạn tiếp",allDone:"ĐÃ GỌI HẾT",
    count:n=>`${n} học sinh`,toastEmpty:"Hãy nhập danh sách học sinh trước nhé!",toastAll:"🎉 Đã gọi hết cả lớp! Bấm “Làm mới lượt gọi” để chơi lại.",
    saved:n=>`Đã lưu ${n} học sinh 🎄`,resetOk:"Đã làm mới lượt gọi ↺",listEmpty:"Danh sách đang trống!",fileNone:"Không tìm thấy tên nào trong file",fileRead:n=>`Đã đọc ${n} tên từ file`,fileErr:"Không đọc được file",xlsErr:"Không tải được thư viện Excel (cần Internet)"}
};
const SAMPLE=["Nguyễn Minh An","Trần Bảo Châu","Lê Gia Hân","Phạm Quốc Huy","Hoàng Thu Hà","Vũ Đức Khang","Đặng Ngọc Lan","Bùi Anh Khoa","Đỗ Thảo My","Ngô Tuấn Kiệt","Dương Khánh Linh","Lý Hải Nam","Phan Mai Phương","Võ Thành Đạt","Đinh Yến Nhi","Trịnh Gia Bảo","Mai Ngọc Anh","Cao Minh Quân","Tạ Hồng Nhung","Hồ Đăng Khôi"];
const DEER=[
  {name:"Rudolph",c:"#e63946"},{name:"Comet",c:"#2f7bff"},{name:"Blitzen",c:"#f0a500"},
  {name:"Dasher",c:"#8f3df0"},{name:"Vixen",c:"#12a87f"},{name:"Cupid",c:"#ff4f9a"}
];

/* ============ hình học phối cảnh (toạ độ logic 1600x900) ============ */
const lerp=(a,b,t)=>a+(b-a)*t;
const lerp2=(a,b,t)=>({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),s:lerp(a.s,b.s,t)});
// Phép chiếu xiên: xe chạy NGANG sang phải (hơi lên cao), làn xa nằm cao hơn và nhỏ hơn
const D=4000; // chiều dài đường đua (px thế giới)
function geom(n){
  const A=[],F=[];
  for(let i=0;i<n;i++){const t=n>1?i/(n-1):0;
    const a={x:lerp(170,420,t),y:lerp(826,606,t),s:lerp(.7,.46,t)};
    A.push(a);F.push({x:a.x+D,y:a.y,s:a.s});}
  return{A,F};
}
let G=geom(5);
const at=(i,q)=>lerp2(G.A[i],G.F[i],q);
const rnd=(a,b)=>a+Math.random()*(b-a);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* ============ vẽ cảnh nền ============ */
function house(x,y,w,h,wall){
  const wn=Math.max(6,w*.2);
  return `<g transform="translate(${x},${y})">
  <rect x="0" y="${-h}" width="${w}" height="${h}" rx="3" fill="${wall}"/>
  <rect x="0" y="${-h}" width="${w}" height="${h}" rx="3" fill="url(#g-shade)"/>
  <polygon points="${-w*.08},${-h+2} ${w/2},${-h-h*.62} ${w*1.08},${-h+2}" fill="#b5453a"/>
  <path d="M${-w*.1},${-h+4} Q${w/2},${-h-h*.78} ${w*1.1},${-h+4} Q${w/2},${-h-h*.52} ${-w*.1},${-h+4}Z" fill="#fff"/>
  <rect x="${w*.7}" y="${-h-h*.55}" width="${w*.12}" height="${h*.3}" fill="#9a4a3a"/>
  <rect x="${w*.14}" y="${-h*.68}" width="${wn}" height="${wn*1.2}" rx="2" fill="#ffe28a" filter="url(#g-glow)"/>
  <rect x="${w*.62}" y="${-h*.68}" width="${wn}" height="${wn*1.2}" rx="2" fill="#ffe28a" filter="url(#g-glow)"/>
  <rect x="${w*.4}" y="${-h*.42}" width="${w*.2}" height="${h*.42}" rx="3" fill="#7a4a21"/>`+
  Array.from({length:7},(_,i)=>`<circle class="bl" style="animation-delay:${(i*.2).toFixed(1)}s" cx="${(-w*.06+i*(w*1.12/6)).toFixed(1)}" cy="${(-h+4+Math.sin(i*1.05)*3).toFixed(1)}" r="${Math.max(2,w*.028)}" fill="${["#ff4d5e","#ffd34d","#4cc9f0","#7dff9a"][i%4]}"/>`).join('')+'</g>';
}
function pine(x,y,h,lights){
  const w=h*.55;let o=`<g transform="translate(${x},${y})"><rect x="${-h*.04}" y="${-h*.12}" width="${h*.08}" height="${h*.12}" fill="#6b3d1c"/>`;
  for(let i=0;i<3;i++){const by=-h*.1-i*h*.27,tw=w*(1-i*.24),th=h*.42;
    o+=`<polygon points="${-tw/2},${by} 0,${by-th} ${tw/2},${by}" fill="#1c7a44"/><polygon points="${-tw/2},${by} 0,${by-th} ${tw/2},${by}" fill="url(#g-shade)"/>`+
       `<path d="M${-tw*.34},${by-th*.34} L0,${by-th} L${tw*.34},${by-th*.34} Q${tw*.15},${by-th*.5} 0,${by-th*.4} Q${-tw*.15},${by-th*.5} ${-tw*.34},${by-th*.34}Z" fill="#fff"/>`;}
  if(lights){const cs=["#ff4d5e","#ffd34d","#4cc9f0","#fff"];for(let i=0;i<9;i++){const yy=-h*(.12+i*.09),xx=Math.sin(i*2.3)*w*(.3-i*.025);o+=`<circle class="bl" style="animation-delay:${(i*.17).toFixed(2)}s" cx="${xx}" cy="${yy}" r="${Math.max(2,h*.02)}" fill="${cs[i%4]}"/>`;}}
  return o+'</g>';
}
function cap(x,y,s){return `<polygon points="${x},${y} ${x-s},${y+s} ${x-s*.35},${y+s*.78} ${x},${y+s*1.15} ${x+s*.4},${y+s*.8} ${x+s},${y+s}" fill="#fff" opacity=".92"/>`;}
function xmasTree(x,y,h){
  let o=`<circle cx="${x}" cy="${y-h*.5}" r="${h*.95}" fill="url(#g-tglow)"/><g transform="translate(${x},${y})"><rect x="-8" y="-14" width="16" height="14" fill="#6b3d1c"/>`;
  for(let i=0;i<5;i++){const by=-10-i*h*.2,tw=h*.62*(1-i*.17),th=h*.34;o+=`<polygon points="${-tw/2},${by} 0,${by-th} ${tw/2},${by}" fill="#1f8a4c"/>`;}
  const cs=["#ff4d5e","#ffd34d","#4cc9f0","#ff9ad5","#fff"];
  for(let i=0;i<22;i++){const yy=-h*(.1+i*.04),xx=Math.sin(i*2.1)*h*(.26-i*.011);o+=`<circle class="bl" style="animation-delay:${(i*.13).toFixed(2)}s" cx="${xx}" cy="${yy}" r="3.5" fill="${cs[i%5]}"/>`;}
  o+=`<polygon points="0,${-h-12} 6,${-h+2} 20,${-h+2} 9,${-h+10} 13,${-h+24} 0,${-h+16} -13,${-h+24} -9,${-h+10} -20,${-h+2} -6,${-h+2}" fill="#ffd34d" filter="url(#g-glow)"/></g>`;
  return o;
}
function snowman(x,y,s){
  return `<g transform="translate(${x},${y}) scale(${s})">
  <ellipse cx="0" cy="4" rx="70" ry="12" fill="#000" opacity=".15"/>
  <circle cx="0" cy="-40" r="52" fill="#fff"/><circle cx="0" cy="-40" r="52" fill="url(#g-shade)"/>
  <circle cx="0" cy="-112" r="38" fill="#fff"/><circle cx="0" cy="-112" r="38" fill="url(#g-shade)"/>
  <path d="M-48 -62 L-96 -96M48 -62 L98 -92" stroke="#6b3d1c" stroke-width="6" stroke-linecap="round"/>
  <path d="M-32 -142 h64 v-8 h-64z" fill="#2f9e5b"/><rect x="-21" y="-190" width="42" height="46" rx="5" fill="#35ad63"/><rect x="-21" y="-162" width="42" height="10" fill="#d62839"/><rect x="-16" y="-186" width="8" height="30" rx="4" fill="#fff" opacity=".35"/>
  <circle cx="-13" cy="-118" r="4.5" fill="#222"/><circle cx="13" cy="-118" r="4.5" fill="#222"/>
  <polygon points="0,-110 30,-104 0,-98" fill="#ff8a1f"/>
  <path d="M-12 -98 q12 10 24 0" stroke="#222" stroke-width="3" fill="none"/>
  <circle cx="-26" cy="-104" r="7" fill="#ff9aa8" opacity=".6"/><circle cx="26" cy="-104" r="7" fill="#ff9aa8" opacity=".6"/>
  <path d="M-34 -84 Q0 -66 34 -84 L38 -72 Q0 -52 -38 -72Z" fill="#d62839"/><rect x="18" y="-74" width="16" height="38" rx="5" fill="#d62839"/>
  <path d="M-30 -84 l8 12M-12 -80 l8 14M6 -80 l8 14M24 -82 l8 12" stroke="#fff" stroke-width="5" opacity=".8"/><circle cx="0" cy="-48" r="4" fill="#222"/><circle cx="0" cy="-28" r="4" fill="#222"/></g>`;
}
function fenceLine(x0,y0,x1,y1,k,count){
  let o='';
  [58,32].forEach(h=>{o+=`<line x1="${x0}" y1="${y0-h*k}" x2="${x1}" y2="${y1-h*k}" stroke="#b0702f" stroke-width="${7*k}" stroke-linecap="round"/>`;});
  for(let i=0;i<=count;i++){const t=i/count,x=lerp(x0,x1,t),y=lerp(y0,y1,t);
    o+=`<rect x="${x-8*k}" y="${y-76*k}" width="${16*k}" height="${76*k}" rx="${6*k}" fill="#935828"/><ellipse cx="${x}" cy="${y-76*k}" rx="${12*k}" ry="${6*k}" fill="#fff"/>`;}
  return o;
}
function pillar(x,yb,u){
  return `<g transform="translate(${x},${yb}) scale(${u})"><ellipse cx="0" cy="2" rx="44" ry="12" fill="#000" opacity=".16"/>
  <rect x="-24" y="-250" width="48" height="250" rx="16" fill="url(#g-cane)" stroke="#c3142b" stroke-width="3"/>
  <rect x="-24" y="-250" width="48" height="250" rx="16" fill="url(#g-shade)"/>
  <ellipse cx="0" cy="-252" rx="32" ry="16" fill="#fff"/><circle cx="0" cy="-266" r="10" fill="#ffd34d" filter="url(#g-glow)"/><ellipse cx="0" cy="-2" rx="32" ry="13" fill="#fff"/></g>`;
}
function gateGeom(){
  const n=G.A.length,a=G.F[0],b=G.F[n-1];
  const x0=a.x+200*a.s+44,y0=a.y+28,u0=a.s/.56,x1=b.x+200*b.s+26,y1=b.y+12,u1=b.s/.56;
  return{x0,y0,u0,x1,y1,u1};
}
function year2026(x,y){
  const digs=[["2","#e8222f","#8d1220"],["0","#7fd1a4","#3d8f66"],["2","#e8222f","#8d1220"],["6","#43b6e0","#1d6f94"]];
  const ff='font-family="Baloo 2,Fredoka,Arial Rounded MT Bold,system-ui,sans-serif" font-weight="900" font-size="150"';
  let o=`<g>`;
  digs.forEach(([d,c,dk],i)=>{
    const dx=x+i*96;let ex='';
    for(let k=8;k>=1;k--)ex+=`<text x="${dx+k*.8}" y="${y+k}" ${ff} fill="${dk}" text-anchor="middle">${d}</text>`;
    o+=ex+`<text x="${dx}" y="${y}" ${ff} fill="${c}" stroke="#fff" stroke-opacity=".55" stroke-width="3" text-anchor="middle">${d}</text>`+
      `<text x="${dx-3}" y="${y-4}" ${ff} fill="#fff" fill-opacity=".1" text-anchor="middle">${d}</text>`;
  });
  for(let i=0;i<18;i++){const t=i/17;o+=`<circle class="bl" style="animation-delay:${(i*.11).toFixed(2)}s" cx="${(x-30+t*330).toFixed(0)}" cy="${(y-48+Math.sin(t*9)*18).toFixed(0)}" r="4.5" fill="${["#ffe27a","#ff6a74","#7fe0ff","#8dff9d"][i%4]}" filter="url(#g-glow)"/>`;}
  o+=`<g transform="translate(${x-52},${y-148}) rotate(-14)"><path d="M0 40 C-2 6 28 -12 56 8 C64 14 66 28 62 40Z" fill="#e8222f"/><rect x="-6" y="32" width="74" height="20" rx="10" fill="#fff"/><circle cx="58" cy="6" r="11" fill="#fff"/></g>`;
  return o+'</g>';
}
function sceneSVG(){
  let o=`<defs>
  <linearGradient id="g-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101f86"/><stop offset=".4" stop-color="#3b50d8"/><stop offset=".75" stop-color="#b060e8"/><stop offset="1" stop-color="#ffb0e2"/></linearGradient>
  <linearGradient id="g-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd2ee"/><stop offset=".3" stop-color="#e9ecff"/><stop offset="1" stop-color="#cfd9ff"/></linearGradient>
  <linearGradient id="g-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7bfee"/><stop offset=".4" stop-color="#dcd3f8"/><stop offset="1" stop-color="#f6f2ff"/></linearGradient>
  <linearGradient id="g-mtn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b73e0"/><stop offset="1" stop-color="#c79be0"/></linearGradient>
  <linearGradient id="g-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
  <radialGradient id="g-tglow"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".85"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient>
  <radialGradient id="g-hglow"><stop offset="0" stop-color="#ffb6e1" stop-opacity=".9"/><stop offset="1" stop-color="#ffb6e1" stop-opacity="0"/></radialGradient>
  <filter id="g-glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="g-blur"><feGaussianBlur stdDeviation="7"/></filter>
  <pattern id="g-cane" width="44" height="44" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)"><rect width="44" height="44" fill="#fff"/><rect width="44" height="22" fill="#e22a3b"/></pattern>
  <linearGradient id="g-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5468"/><stop offset="1" stop-color="#c3142b"/></linearGradient>
  <path id="g-txt" d="M672 478 Q885 388 1098 478"/>
  </defs>`;
  o+=`<rect width="1600" height="480" fill="url(#g-sky)"/>`;
  o+=`<defs><linearGradient id="g-au1" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#4dffc3" stop-opacity="0"/><stop offset=".6" stop-color="#4dffc3" stop-opacity=".5"/><stop offset="1" stop-color="#a06bff" stop-opacity="0"/></linearGradient><linearGradient id="g-au2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff7ad9" stop-opacity="0"/><stop offset=".6" stop-color="#ff7ad9" stop-opacity=".42"/><stop offset="1" stop-color="#6bd2ff" stop-opacity="0"/></linearGradient></defs><g filter="url(#g-blur)"><path class="au" d="M-40 330 C200 120 420 280 640 150 C780 70 900 160 1040 110 L1040 300 C860 330 700 250 520 330 C320 420 140 330 -40 420Z" fill="url(#g-au1)"/><path class="au" style="animation-delay:-3s" d="M600 300 C820 100 1040 260 1240 120 C1400 20 1520 120 1660 90 L1660 280 C1500 300 1380 230 1220 300 C1040 380 800 280 600 400Z" fill="url(#g-au2)"/></g>`;
  for(let i=0;i<70;i++){o+=`<circle class="tw" style="animation-delay:${rnd(0,2.4).toFixed(2)}s" cx="${rnd(0,1600).toFixed(0)}" cy="${rnd(0,330).toFixed(0)}" r="${rnd(.8,2.6).toFixed(1)}" fill="#fff"/>`;}
  o+=`<ellipse cx="1020" cy="470" rx="760" ry="130" fill="url(#g-hglow)"/>`;
  const back=o;o='';
  o+='<g id="g-mt">';
  o+=`<path d="M0 480 L0 400 L110 300 L200 372 L310 262 L430 384 L530 332 L640 440 L760 372 L880 470 L1000 400 L1110 320 L1210 296 L1320 380 L1450 322 L1600 410 L1600 480Z" fill="url(#g-mtn)"/>`;
  [[110,300,38],[310,262,44],[1210,296,44],[1450,322,38],[530,332,30]].forEach(([x,y,s])=>o+=cap(x,y,s));
  // làng xa
  [[580,466,46,30,'#6bbfd0'],[640,466,38,26,'#ea5a50'],[760,466,44,28,'#6bbfd0'],[1180,466,52,34,'#78b987'],[1250,466,44,30,'#ea5a50'],[1330,466,60,38,'#6bbfd0']].forEach(a=>o+=house(...a));
  [[540,466,60],[700,466,52],[1130,466,56],[1400,466,70],[1450,466,56]].forEach(([x,y,h])=>o+=pine(x,y,h,false));
  o+='</g><use href="#g-mt" transform="translate(3200,0) scale(-1,1)"/>';
  o+=`<rect x="0" y="466" width="3200" height="434" fill="url(#g-ground)"/>`;
  const far=o;o='';
  // đồi bên trái + nhà lớn
  o+=`<path d="M0 330 C160 330 380 400 700 520 L700 900 L0 900Z" fill="#f4f6ff"/><path d="M0 330 C160 330 380 400 700 520" stroke="#fff" stroke-width="6" fill="none"/>`;
  o+=house(60,420,180,126,'#6bbfd0')+house(300,470,134,92,'#ea5a50')+pine(520,500,150,true);
  o+=pine(30,560,230,true)+pine(260,520,120,true);
  o+=xmasTree(1200,474,110)+snowman(610,540,.5);
  o+=pine(1500,480,190,true)+pine(1580,540,250,true)+pine(1420,468,110,true)+pine(1310,466,72,false);
  o+=year2026(745,440);
  {const items=[];
   for(let x=1700;x<3150;x+=rnd(70,170)){const by=rnd(468,545),r=Math.random();
     items.push([by,r<.55?pine(x,by,rnd(90,230),Math.random()<.5):house(x,by,rnd(70,130),rnd(50,90),["#6bbfd0","#ea5a50","#78b987","#f0a65a"][Math.floor(rnd(0,4))])]);}
   items.sort((a,b)=>a[0]-b[0]);o+=items.map(a=>a[1]).join('')+xmasTree(2350,486,130)+snowman(2760,548,.55);}
  const mid=o;
  return{back,far,mid};
}
function lanesSVG(n,g){
  const WW=6000;let o='';
  o+=`<polygon points="-20,524 ${WW+20},524 ${WW+20},900 -20,900" fill="#fff"/>`;
  o+=`<polygon points="-20,542 ${WW+20},542 ${WW+20},900 -20,900" fill="url(#g-road)"/>`;
  o+=`<rect x="-20" y="542" width="${WW+40}" height="8" fill="#bfb5ea" opacity=".6"/>`;
  for(let i=0;i<150;i++){o+=`<ellipse cx="${(i*40+rnd(0,40)).toFixed(0)}" cy="${rnd(556,890).toFixed(0)}" rx="${rnd(14,50).toFixed(0)}" ry="${rnd(2,6).toFixed(1)}" fill="#fff" opacity="${rnd(.25,.6).toFixed(2)}"/>`;}
  o+=fenceLine(0,520,WW,520,.34,115);
  for(let i=0;i<=76;i++){const x=i*78,col=["#ff4d5e","#ffd34d","#4cc9f0","#7dff9a","#ff7ad9"][i%5],y=(493+Math.sin(i*1.7)*3).toFixed(0);
    o+=`<circle class="bl" style="animation-delay:${(i*.09).toFixed(2)}s" cx="${x}" cy="${y}" r="9" fill="${col}" opacity=".35"/><circle class="bl" style="animation-delay:${(i*.09).toFixed(2)}s" cx="${x}" cy="${y}" r="4.5" fill="${col}"/>`;}
  for(let x=330;x<WW-400;x+=420)o+=pillar(x,522,.3);
  for(let i=0;i<n-1;i++){
    const m=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2,s:(a.s+b.s)/2});
    const a0=m(g.A[i],g.A[i+1]),f0=m(g.F[i],g.F[i+1]);
    for(let t=-.05;t<1.15;t+=86/D){
      const p=lerp2(a0,f0,t),q=lerp2(a0,f0,t+46/D),wp=4.5*p.s,wq=4.5*q.s;
      o+=`<polygon points="${p.x},${p.y-wp} ${q.x},${q.y-wq} ${q.x},${q.y+wq} ${p.x},${p.y+wp}" fill="rgba(255,255,255,.95)"/>`;}
  }
  // vạch xuất phát
  const a=g.A[0],b=g.A[n-1];
  o+=`<line x1="${a.x+30}" y1="${a.y+30*a.s}" x2="${b.x+30}" y2="${b.y+8}" stroke="#fff" stroke-width="12" stroke-linecap="round"/><line x1="${a.x+30}" y1="${a.y+30*a.s}" x2="${b.x+30}" y2="${b.y+8}" stroke="#e22a3b" stroke-width="12" stroke-dasharray="22 22"/>`;
  // vạch đích + cổng (phần xa)
  const f=g.F[0],l=g.F[n-1],gg=gateGeom();
  const fx0=f.x+200*f.s,fx1=l.x+200*l.s;
  o+=`<line x1="${fx0}" y1="${f.y+30*f.s}" x2="${fx1}" y2="${l.y+8}" stroke="#fff" stroke-width="14" stroke-linecap="round"/><line x1="${fx0}" y1="${f.y+30*f.s}" x2="${fx1}" y2="${l.y+8}" stroke="#1b1b1b" stroke-width="14" stroke-dasharray="14 14"/>`;
  o+=pillar(gg.x1,gg.y1,gg.u1);
  // băng rôn FINISH nối hai cột
  const t0={x:gg.x0,y:gg.y0-250*gg.u0},t1={x:gg.x1,y:gg.y1-250*gg.u1};
  const h0=80*gg.u0,h1=80*gg.u1,d0=24*gg.u0,d1=24*gg.u1;
  o+=`<polygon points="${t0.x},${t0.y+d0} ${t1.x},${t1.y+d1} ${t1.x},${t1.y+d1+h1} ${t0.x},${t0.y+d0+h0}" fill="url(#g-beam)" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>`;
  const mx=(t0.x+t1.x)/2,my=(t0.y+d0+h0/2+t1.y+d1+h1/2)/2,ang=Math.atan2(t1.y-t0.y,t1.x-t0.x)*180/Math.PI,um=(gg.u0+gg.u1)/2;
  o+=`<text transform="translate(${mx},${my+22*um}) rotate(${ang})" font-size="${46*um}" font-weight="900" fill="#fff" stroke="#a80f25" stroke-width="3" paint-order="stroke" text-anchor="middle" font-family="Baloo 2,Fredoka,Arial Rounded MT Bold,system-ui,sans-serif" letter-spacing="2">FINISH</text>`;
  for(let i=0;i<=14;i++){const t=i/14,x=lerp(t0.x,t1.x,t),y=lerp(t0.y+d0+h0+3,t1.y+d1+h1+3,t);
    o+=`<circle class="bl" style="animation-delay:${(i*.1).toFixed(1)}s" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(5*lerp(gg.u0,gg.u1,t)).toFixed(1)}" fill="${["#ffe27a","#ff6a74","#7fe0ff","#fff"][i%4]}" filter="url(#g-glow)"/>`;}
  const sx=mx-6*um,sy=my-70*um;
  o+=`<polygon transform="translate(${sx},${sy}) scale(${um})" points="0,-46 12,-14 46,-12 20,8 28,42 0,22 -28,42 -20,8 -46,-12 -12,-14" fill="#ffd34d" stroke="#e0a000" stroke-width="4" stroke-linejoin="round" filter="url(#g-glow)"/>`;
  return o;
}
function gateFront(){const gg=gateGeom();return pillar(gg.x0,gg.y0,gg.u0);}
function fgSVG(){
  return `<g filter="url(#g-blur)" opacity=".92">
  <rect x="360" y="838" width="190" height="110" rx="12" fill="#1c1c2c"/><rect x="360" y="858" width="190" height="22" fill="#d62839"/><ellipse cx="455" cy="842" rx="150" ry="22" fill="#26263a"/>
  <circle cx="1130" cy="905" r="104" fill="#e63946"/><path d="M1070 830 C1050 790 1020 790 1000 760M1190 832 C1215 790 1250 790 1268 756" stroke="#8a4a22" stroke-width="16" fill="none" stroke-linecap="round"/><circle cx="1130" cy="905" r="104" fill="url(#g-shade)"/>
  <circle cx="60" cy="930" r="86" fill="#f0a15a"/><circle cx="250" cy="940" r="64" fill="#9b6bd6"/><circle cx="770" cy="950" r="76" fill="#f0b94a"/><circle cx="1500" cy="930" r="70" fill="#4aa86a"/>
  </g>`;
}
function deerLayers(k,tx,ty,body,col,mode,ph){
  const V='viewBox="0 0 480 210"',T=`transform="translate(${tx},${ty}) scale(${k})"`;
  const P=(x,y)=>`${(tx+k*x).toFixed(1)}px ${(ty+k*y).toFixed(1)}px`;
  const leg=(id,hx,hy,d)=>`<svg class="lg" ${V} style="transform-origin:${P(hx,hy)};animation-delay:${d}s"><use href="#${id}" ${T}/></svg>`;
  const pair=(a,b,d)=>`<svg class="lp" ${V} style="transform-origin:${P(65,84)};animation-delay:${d}s"><use href="#${a}" ${T}/><use href="#${b}" ${T}/></svg>`;
  const bd=`<svg class="${body}" ${V}><use href="#srr-dbody" ${T} style="color:${col}"/></svg>`;
  if(mode==="full")return leg("srr-lff",96,76,ph)+leg("srr-lfr",46,78,ph-.17)+bd+leg("srr-lnf",84,84,ph-.05)+leg("srr-lnr",50,86,ph-.22);
  return pair("srr-lff","srr-lfr",ph)+bd+pair("srr-lnf","srr-lnr",ph-.17);
}
function racerSVG(i,c){
  const st=`style="color:${c}"`,V='viewBox="0 0 480 210"';
  return `<svg ${V}><defs><radialGradient id="rs${i}"><stop offset="0" stop-color="#000" stop-opacity=".4"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
  <ellipse cx="240" cy="200" rx="230" ry="12" fill="url(#rs${i})"/>
  <g stroke="#6b3d1c" stroke-width="3.5" fill="none" stroke-linecap="round"><path d="M212 104 Q240 112 262 124"/><path d="M296 124 Q322 124 340 126"/><path d="M372 130 Q384 128 394 128"/></g>
  <g stroke="#000" stroke-opacity=".12">
    <rect x="24" y="26" width="48" height="44" rx="10" fill="#2ea75a"/><rect x="43" y="26" width="10" height="44" fill="#ffd34d"/><rect x="24" y="42" width="48" height="10" fill="#ffd34d"/>
    <rect x="62" y="18" width="40" height="36" rx="10" fill="#3a7bd5"/><rect x="77" y="18" width="9" height="36" fill="#fff"/><rect x="62" y="30" width="40" height="8" fill="#fff"/>
    <rect x="12" y="52" width="46" height="26" rx="9" fill="#e63946"/><rect x="29" y="52" width="9" height="26" fill="#ffd34d"/>
  </g>
  <path d="M44 26 q-14 -16 -2 -18 q10 2 2 18 q14 -14 20 -6 q2 8 -20 6Z" fill="#ffd34d"/></svg>
  ${deerLayers(.5,372,95,"dC",c,"pair",-.08)}
  ${deerLayers(.68,292,95,"dB",c,"pair",-.04)}
  ${deerLayers(.9,222,93,"dA",c,"full",0)}
  <svg class="sa" ${V}><use href="#srr-santa" x="70" y="-34" width="134" height="128"/></svg>
  <svg ${V}><use href="#srr-sled" x="0" y="0" width="250" height="210" ${st}/></svg>`;
}

function mount(target,opts){
  opts=opts||{};
  const host=typeof target==="string"?document.querySelector(target):target;
  if(!host) throw new Error("SantaRace: không tìm thấy vùng chứa "+target);
  const L=LANG[opts.lang]||LANG.en;
  const ext=typeof opts.getPool==="function"; // chế độ tích hợp: web chủ cấp danh sách & nhận kết quả
  let awaitingHost=false;
  const root=document.createElement("div");
  root.className="srr";
  if(opts.height) root.style.height=opts.height; else root.style.aspectRatio="16/9";
  root.innerHTML=TEMPLATE.replace(/\{\{(\w+)\}\}/g,(m,k)=>typeof L[k]==="string"?L[k]:m);
  const holder=document.createElement("div");holder.style.cssText="display:block;width:100%;height:"+(opts.height||"auto");
  const sh=holder.attachShadow({mode:"open"});injectCSS(sh);sh.appendChild(root);host.appendChild(holder); // Shadow DOM: không đụng CSS của web chủ
  const $=id=>root.querySelector("#"+id);

  /* ---------- state ---------- */
  const KEY=opts.storageKey||"santa-race-v3";
  let S={students:SAMPLE,called:[],lanes:5,norepeat:true,duration:12};
  if(!ext)try{const sv=JSON.parse(localStorage.getItem(KEY));if(sv&&sv.students&&sv.students.length)S={...S,...sv};}catch(e){}
  if(Array.isArray(opts.students)&&opts.students.length){
    const ns=opts.students.map(s=>String(s).trim()).filter(Boolean);
    if(ns.join("\n")!==S.students.join("\n"))S.called=[];S.students=ns;}
  if(opts.lanes)S.lanes=Math.max(3,Math.min(6,+opts.lanes));
  if(typeof opts.noRepeat==="boolean")S.norepeat=opts.noRepeat;
  if(opts.duration)S.duration=opts.duration;
  S.duration=Math.max(6,Math.min(40,+S.duration||12));
  const save=()=>{if(ext)return;try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};
  let fresh=false,cam=0,racers=[],running=false,pendingWinner=null,soundOn=true,stageScale=1;

  /* ---------- nền ---------- */
  const stage=$("stage"),track=$("track");
  const SC=sceneSVG();$("bg").innerHTML=SC.back;$("far").innerHTML=SC.far;$("mid").innerHTML=SC.mid;
  $("fg").innerHTML=fgSVG();
  (()=>{let h="";const cs=["#ffe27a","#ff7ad9","#6bd2ff","#a6ff9e","#fff"];
    for(let i=0;i<20;i++){const s=rnd(14,46);h+=`<i style="left:${rnd(0,1560)}px;top:${rnd(40,820)}px;width:${s}px;height:${s}px;background:radial-gradient(circle,${cs[i%4]},transparent 70%);animation-delay:${rnd(0,4).toFixed(1)}s;animation-duration:${rnd(3,6).toFixed(1)}s"></i>`;}
    const sc=["#fff","#ffe27a","#9fe9ff","#ffb3ec","#c9b3ff"];for(let i=0;i<34;i++){h+=`<b style="left:${rnd(0,1580).toFixed(0)}px;top:${rnd(20,860).toFixed(0)}px;font-size:${rnd(14,40).toFixed(0)}px;color:${sc[i%5]};animation-delay:${rnd(0,3.5).toFixed(2)}s;animation-duration:${rnd(1.6,3.6).toFixed(2)}s">✦</b>`;}
    $("bokeh").innerHTML=h;})();

  /* ---------- audio ---------- */
  let AC=null;
  function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(AC&&AC.state==="suspended")AC.resume();return AC;}
  function bell(freq,dur=1.2,vol=.25){
    if(!soundOn||(opts.isMuted&&opts.isMuted()))return;const a=ac();if(!a)return;const t=a.currentTime;
    [[1,1],[2.76,.35],[5.4,.15]].forEach(([m,g])=>{
      const o=a.createOscillator(),v=a.createGain();o.type="sine";o.frequency.value=freq*m;
      v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(vol*g,t+.005);v.gain.exponentialRampToValueAtTime(.0001,t+dur);
      o.connect(v).connect(a.destination);o.start(t);o.stop(t+dur+.05);});
  }
  const PENTA=[659,784,880,988,1175,1319];
  const fanfare=()=>[523,659,784,1047,1319].forEach((f,i)=>setTimeout(()=>bell(f,1.6,.28),i*120));

  /* ---------- fx canvas ---------- */
  const cv=$("fx"),cx=cv.getContext("2d");let W=0,H=0;
  const parts=[];
  const flakes=Array.from({length:110},()=>({x:Math.random(),y:Math.random(),r:rnd(1,3.4),v:rnd(.3,1),d:rnd(0,6)}));
  let sOff={x:0,y:0},Z={z:1,ox:800,oy:520};
  function rp(r,fx,fy){
    const o=at(r.idx,r.q||0);let lx=o.x-cam+(fx-.5)*480*o.s,ly=o.y-(1-fy)*210*o.s;
    lx=Z.ox+(lx-Z.ox)*Z.z;ly=Z.oy+(ly-Z.oy)*Z.z;           // tính cả camera zoom
    return[sOff.x+lx*stageScale,sOff.y+ly*stageScale];
  }
  function confetti(x,y,n=140){
const cols=["#ff4d5e","#ffcf4a","#3ddc97","#4cc9f0","#fff","#ff70a6","#b388ff"];
    for(let i=0;i<n;i++){const a=rnd(-Math.PI,0),s=rnd(5,17);
      parts.push({k:"c",x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:.28,life:rnd(90,170),w:rnd(6,12),h:rnd(4,8),col:cols[i%cols.length],rot:rnd(0,6),vr:rnd(-.3,.3)});}
  }
  function burst(x,y,col){

    for(let i=0;i<24;i++){const a=rnd(0,6.28),s=rnd(2,7.5);parts.push({k:"s",x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-1,g:.08,life:rnd(18,36),r:rnd(2,5.5)*Math.max(.7,stageScale),col:i%3?col:"#fff"});}
  }
  function whoosh(){
    if(!soundOn||(opts.isMuted&&opts.isMuted()))return;const a=ac();if(!a)return;const t=a.currentTime,o=a.createOscillator(),v=a.createGain();
    o.type="sawtooth";o.frequency.setValueAtTime(180,t);o.frequency.exponentialRampToValueAtTime(1100,t+.55);
    v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(.07,t+.08);v.gain.exponentialRampToValueAtTime(.0001,t+.7);
    o.connect(v).connect(a.destination);o.start(t);o.stop(t+.75);
  }
  function trail(x,y,col){

    for(let i=0;i<1;i++)parts.push({k:"s",x,y,vx:rnd(-3.2,-.8),vy:rnd(-2.4,-.2),g:.1,life:rnd(20,38),r:rnd(2,5)*Math.max(.6,stageScale),col:"#fff"});
    parts.push({k:"s",x,y,vx:rnd(-4,-1.5),vy:rnd(-1,1),g:0,life:rnd(14,26),r:rnd(1.5,3.2)*Math.max(.6,stageScale),col:"#ffd95a"});
  }
  let raf=0;
  function fxLoop(){
    if(!root.isConnected)return;
    if(!root.getClientRects().length){raf=requestAnimationFrame(fxLoop);return;}
    cx.clearRect(0,0,W,H);cx.fillStyle="rgba(255,255,255,.85)";
    for(const f of flakes){f.y+=f.v*.0018;f.d+=.02;if(f.y>1){f.y=-.02;f.x=Math.random();}
      cx.beginPath();cx.arc((f.x+Math.sin(f.d)*.01)*W,f.y*H,f.r,0,7);cx.fill();}
    for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life--;p.x+=p.vx;p.y+=p.vy;p.vy+=p.g;
      if(p.life<=0||p.y>H+30){parts.splice(i,1);continue;}
      if(p.k==="c"){p.vx*=.99;p.rot+=p.vr;cx.save();cx.translate(p.x,p.y);cx.rotate(p.rot);cx.fillStyle=p.col;cx.fillRect(-p.w/2,-p.h/2,p.w,p.h);cx.restore();}
      else{cx.globalAlpha=Math.min(1,p.life/16);cx.fillStyle=p.col;cx.beginPath();cx.arc(p.x,p.y,p.r,0,7);cx.fill();cx.globalAlpha=1;}}
    raf=requestAnimationFrame(fxLoop);
  }

  /* ---------- layout ---------- */
  function fit(){
    const rw=root.clientWidth,rh=root.clientHeight;if(!rw||!rh)return;
    stageScale=Math.min(rw/1600,rh/900);
    stage.style.transform=`scale(${stageScale})`;
    sOff={x:(rw-1600*stageScale)/2,y:(rh-900*stageScale)/2};stage.style.left=sOff.x+"px";stage.style.top=sOff.y+"px";
    W=cv.width=rw;H=cv.height=rh;
  }
  const ro=new ResizeObserver(fit);ro.observe(root);

  /* ---------- đường đua ---------- */
  function buildTrack(){
    track.innerHTML="";racers=[];
    const pool=shuffle(remaining()),n=Math.max(1,Math.min(S.lanes,pool.length||1));G=geom(n);fresh=true;
    $("lanesvg").innerHTML=lanesSVG(n,G);$("gf").innerHTML=gateFront();cam=0;applyCam();Z={z:1,ox:800,oy:520};applyZoom();stage.classList.remove("racing");
    const order=shuffle(DEER).slice(0,n);
    order.forEach((d,i)=>{
      const el=document.createElement("div");el.className="racer";el.style.setProperty("--c",d.c);
      el.innerHTML=`<div class="boost"></div><div class="tt">🔥 TURBO!</div><div class="tag"></div><div class="rig">${racerSVG(i,d.c)}</div><div class="gift">🎁</div>`;
      track.appendChild(el);
      const tg=el.querySelector(".tag"),st=pool[i];tg.textContent=st!=null?S.students[st]:"—";
      const o0=at(i,0);el.style.zIndex=Math.round(o0.y);tg.style.setProperty("--ts",Math.max(1,13/(22*o0.s)).toFixed(2));
      racers.push({el,d,idx:i,student:st,tag:tg});
    });
    $("mini").innerHTML='<i class="mflag">🏁</i>'+racers.map(r=>`<b style="background:${r.d.c};left:3%"></b>`).join("");
    racers.forEach((r,i)=>{r.dot=$("mini").children[i+1];place(r,0);});
  }
  function applyZoom(){
    const zw=$("zw");
    if(Math.abs(Z.z-1)<.002){zw.style.transform="";return;}
    zw.style.transformOrigin=`${Z.ox.toFixed(1)}px ${Z.oy.toFixed(1)}px`;zw.style.transform=`scale(${Z.z.toFixed(4)})`;
  }
  function applyCam(){
    $("lanesvg").style.transform=`translateX(${-cam}px)`;
    $("mid").style.transform=`translateX(${-cam*.35}px)`;
    $("far").style.transform=`translateX(${-cam*.06}px)`;
    $("gfsvg").style.transform=`translateX(${-cam}px)`;
  }
  function place(r,q){
    const o=at(r.idx,q);
    r.el.style.transform=`translate(${o.x-cam-240}px,${o.y-210}px) scale(${o.s}) rotate(${(r.lean||0).toFixed(2)}deg)`;
  }

  /* ---------- banner ---------- */
  function banner(txt,cls=""){const b=$("banner");b.className="banner "+cls;b.innerHTML=`<span>${txt}</span>`;}
  function bannerOut(){const b=$("banner");b.classList.add("fade");setTimeout(()=>{if(b.classList.contains("fade"))b.innerHTML="";},600);}

  /* ---------- đua ---------- */
  // vận tốc mỗi đội dao động mượt (tăng tốc / hụt hơi / bứt tốc) -> có cảnh vượt lên, bị vượt lại
  function speedTable(T,rank,role){
    const N=Math.ceil(T*60),arr=new Float32Array(N+1);
    const w=[rnd(.8,1.3),rnd(1.5,2.4),rnd(3,4.4)],ph=w.map(()=>rnd(0,6.28)),am=[rnd(.3,.45),rnd(.15,.26),rnd(.05,.1)];
    const surges=[];for(let k=0;k<3;k++)surges.push({at:rnd(.12+k*.25,.3+k*.25),w:rnd(.05,.09),a:rnd(.55,1)});
    const sp={c0:rnd(.3,.55),amp:rnd(1.5,2.1)};
    let acc=0;
    for(let i=0;i<=N;i++){
      const tt=i/60,u=tt/T;
      let v=1;for(let k=0;k<3;k++)v+=am[k]*Math.sin(w[k]*tt*(8/Math.max(8,T)*2+.4)*2+ph[k]);
      surges.forEach(s=>v+=s.a*Math.exp(-Math.pow((u-s.at)/s.w,2)));   // các pha bứt tốc / vượt lên
      if(rank<=2)v+=(rank===0?.7:.45)*Math.exp(-Math.pow((u-.9)/.06,2)); // nước rút cuối
      if(role==="charge"){ // tụt lại phía sau rồi đột ngột bứt phá
        const c0=sp.c0;v*=1-.3/(1+Math.exp((u-c0)/.03));
        v+=sp.amp*Math.exp(-Math.pow((u-(c0+.1))/.055,2));
      }else if(role==="fade"){ // lao lên đầu rồi hụt hơi
        v*=1+.32/(1+Math.exp((u-.28)/.04))-.16/(1+Math.exp(-(u-.55)/.05));
      }
      v*=1-Math.exp(-tt*2.2);
      acc+=Math.max(.2,v)/60;arr[i]=acc;
    }
    return arr;
  }
  function prog(r,t){
    const a=r.tab,N=a.length-1,x=Math.max(0,Math.min(t/r.T,1))*N,i=Math.min(N-1,Math.floor(x)),f=x-i;
    return (a[i]+(a[i+1]-a[i])*f)/a[N];
  }
  function remaining(){
    if(ext){S.students=opts.getPool().map(String);S.called=[];S.norepeat=true;return S.students.map((_,i)=>i);}
    if(!S.norepeat)return S.students.map((_,i)=>i);
    const done=new Set(S.called);return S.students.map((_,i)=>i).filter(i=>!done.has(i));
  }
  function setVal(txt,pop){
    const v=$("val");v.textContent=txt;const n=txt.length;
    v.style.fontSize=(txt==="?"?92:n<=10?68:n<=14?52:n<=18?44:n<=24?36:30)+"px";
    v.classList.remove("pop");if(pop){void v.offsetWidth;v.classList.add("pop");}
  }
  async function startRace(){
    if(running)return;
    if(ext)remaining();
    if(!S.students.length){if(!ext)openList();return toast(L.toastEmpty);}
    const rem=remaining();
    if(!rem.length){toast(L.toastAll);if(!ext)openList();return;}
    running=true;ac();$("btnStart").disabled=true;
    if(!fresh)buildTrack();
    fresh=false;setVal("?");
    const finishOrder=shuffle(racers.map((_,i)=>i));
    const base=S.duration*rnd(.97,1.03),spread=Math.max(1,S.duration/8);
    racers.forEach(r=>{r.rank=finishOrder.indexOf(r.idx);r.role="steady";});
    const winner=racers.find(r=>r.rank===0);pendingWinner=winner.student;
    const others=shuffle(racers.filter(r=>r!==winner));
    if(Math.random()<.7)winner.role="charge";
    if(others[0])others[0].role="charge";
    if(others[1])others[1].role="fade";
    if(others[2]&&Math.random()<.6)others[2].role="fade";
    racers.forEach(r=>{r.T=base+(r.rank===0?0:(.12+r.rank*rnd(.18,.4))*spread);r.done=false;r.tab=speedTable(r.T,r.rank,r.role);});
    banner(L.ready);bell(784,1.1,.3);await sleep(950);
    banner(L.set);bell(784,1.1,.3);await sleep(950);
    banner(L.go,"go");bell(1175,1.6,.35);
    racers.forEach(r=>r.el.classList.add("running"));
    await sleep(500);
    banner(L.great,"long");setTimeout(bannerOut,1300);
    stage.classList.add("racing");
    const camMax=(()=>{const a=G.F[0],b=G.F[G.F.length-1];return((a.x+200*a.s)+(b.x+200*b.s))/2-1020;})();
    const t0=performance.now();let lastTrail=0,lastBell=0,lastNow=0,turbos=0,lastTurbo=-9e9;
    await new Promise(done=>{
      const tick=now=>{
        const dt=Math.min(.05,lastNow?(now-lastNow)/1000:.016);lastNow=now;
        const t=(now-t0)/1000;let allDone=true,lead=-1e9,last=1e9;
        for(const r of racers){
          let q=prog(r,t);if(t>r.T){const e=t-r.T;q=1+.07*(1-Math.exp(-e*3));}
          r.q=q;const wx=at(r.idx,q).x;
          r.vx=r.wx!=null?(wx-r.wx)/Math.max(dt,.001):0;r.wx=wx;
          lead=Math.max(lead,wx);last=Math.min(last,wx);
        }
        // camera bám đoàn đua, luôn giữ cả đoàn trong khung hình
        let tgt=(lead+last)/2-780;tgt=Math.min(tgt,last-150);tgt=Math.max(tgt,lead-1180);tgt=Math.max(0,Math.min(tgt,camMax));
        cam+=(tgt-cam)*(1-Math.exp(-dt*3.5));applyCam();
        // camera zoom: bám đội TURBO, chặng cuối và khoảnh khắc photo finish
        {
          let tz=1,foc=null;
          if(winner.done){tz=1.18;foc=winner;}
          else if(lead>camMax+1020-650){tz=1.1;foc=racers.reduce((a,b)=>a.wx>b.wx?a:b);}
          let fx=Z.ox,fy=Z.oy;
          if(foc){const o=at(foc.idx,foc.q);fx=o.x-cam;fy=o.y-70*o.s;}
          const kk=1-Math.exp(-dt*(tz>Z.z?1.6:1.2));
          Z.z+=(tz-Z.z)*kk;if(foc){Z.ox+=(fx-Z.ox)*(1-Math.exp(-dt*2));Z.oy+=(fy-Z.oy)*(1-Math.exp(-dt*2));}
          applyZoom();
        }
        const vm=racers.reduce((s,r)=>s+r.vx,0)/racers.length||1;
        [...racers].sort((a,b)=>b.wx-a.wx).forEach((r,k)=>{
          if(k>=Math.ceil(racers.length/2)&&t>2&&t<r.T*.92&&!r.done&&r.vx>vm*1.6&&turbos<3&&now-lastTurbo>2500){ // đội đang ở nửa sau bỗng tăng tốc
            turbos++;lastTurbo=now;r.turboAt=now;r.turboUntil=now+1400;r.el.classList.remove("turbo");void r.el.offsetWidth;r.el.classList.add("turbo");
            setTimeout(()=>r.el.classList.remove("turbo"),1400);whoosh();burst(...rp(r,.2,.7),"#ff9a2e");
          }
          if(r.rk!=null&&k<r.rk&&t>1.2&&!r.done&&now-(r.ot||0)>1500){r.ot=now;
            burst(...rp(r,.5,.4),r.d.c);bell(PENTA[Math.floor(rnd(2,6))],.6,.1);
            r.tag.classList.remove("ot");void r.tag.offsetWidth;r.tag.classList.add("ot");}
          r.rk=k;
        });
        for(const r of racers){
          r.lean=(r.lean||0)+(Math.max(-3,Math.min(5,(r.vx/vm-1)*7))-(r.lean||0))*.12;
          place(r,r.q);
          if(!r.done&&now-(r.rt||0)>140){r.rt=now;
            if(!r.anims)r.anims=r.el.getAnimations({subtree:true}).filter(a=>/leg|gal|bob|wave/.test(a.animationName||''));
            const rate=Math.max(.6,Math.min(1.7,r.vx/300));r.anims.forEach(a=>{try{a.updatePlaybackRate(rate);}catch(e){}});}
          if(r.dot)r.dot.style.left=(3+Math.min(1,r.q)*89)+"%";
          if(t>=r.T&&!r.done){
            r.done=true;r.el.classList.remove("running");
            if(r===winner){
              r.el.classList.add("winner");r.el.style.zIndex=9999;banner(L.photo,"go long");
              confetti(...rp(r,.5,0),170);fanfare();
              [0,1,2].forEach(i=>setTimeout(()=>confetti(rnd(.25,.75)*W,H*.5,90),250+i*320));
            }else{confetti(...rp(r,.5,0),18);bell(PENTA[r.rank%6],.9,.12);}
          }
          if(!r.done){allDone=false;
            if(now-lastTrail>60){trail(...rp(r,.14,.9),now<(r.turboUntil||0)?"#ff9a2e":r.d.c);if(now<(r.turboUntil||0))trail(...rp(r,.08,.8),"#ffe27a");}}
        }
        if(now-lastTrail>60)lastTrail=now;
        if(now-lastBell>230&&!allDone){lastBell=now;bell(PENTA[Math.floor(Math.random()*6)]*(Math.random()<.3?.5:1),.5,.07);}
        allDone?done():requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await sleep(1300);bannerOut();showResult();
  }

  /* ---------- kết quả ---------- */
  function showResult(){
    if(ext){ // trả kết quả cho web chủ, web chủ tự hiện hộp thoại
      const idx=pendingWinner;setVal(S.students[idx],true);awaitingHost=true;
      try{opts.onWinner&&opts.onWinner({name:S.students[idx],index:idx,calledCount:0,total:S.students.length});}catch(e){console.error(e);}
      return;
    }
    const idx=pendingWinner;
    $("winName").textContent=S.students[idx];
    $("namecard").style.display="block";$("resultBtns").style.display="flex";
    $("resultModal").classList.add("show");
    setVal(S.students[idx],true);
    [0,1,2].forEach(i=>setTimeout(()=>confetti(rnd(.15,.85)*W,H*.6,110),i*350));
    S.called.push(idx);save();renderMeta();
    try{opts.onWinner&&opts.onWinner({name:S.students[idx],index:idx,calledCount:S.called.length,total:S.students.length});}catch(e){console.error(e);}
  }
  function closeResult(){
    $("resultModal").classList.remove("show");
    pendingWinner=null;running=false;buildTrack();$("btnStart").disabled=false;
    if(!remaining().length)$("startTxt").innerHTML=L.allDone;else $("startTxt").innerHTML=L.again;
  }
  $("btnNext").onclick=closeResult;$("btnCloseRes").onclick=closeResult;

  /* ---------- meta ---------- */
  function renderMeta(){
    const left=remaining().length,total=ext&&opts.getTotal?opts.getTotal():S.students.length;
    $("counter").textContent=L.left(S.norepeat?left:total,total);
    const h=$("history");h.innerHTML="";
    if(ext){return;}
    if(!S.called.length){h.innerHTML=`<span class="muted">${L.none}</span>`;return;}
    [...S.called].reverse().forEach((i,k)=>{const c=document.createElement("span");c.className="chip";c.innerHTML=`<b>${S.called.length-k}.</b>`;c.append(S.students[i]);h.appendChild(c);});
  }

  /* ---------- danh sách ---------- */
  function openList(){
    $("names").value=S.students.join("\n");$("lanes").value=S.lanes;$("dur").value=S.duration;$("durVal").textContent=S.duration+L.sec;$("norepeat").checked=S.norepeat;
    countNames();$("listModal").classList.add("show");
  }
  const parseNames=t=>t.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  function countNames(){$("nameCount").textContent=L.count(parseNames($("names").value).length);}
  $("names").oninput=countNames;
  $("dur").oninput=()=>{$("durVal").textContent=$("dur").value+L.sec;};
  $("btnList").onclick=()=>{if(!running)openList();};
  $("btnClose").onclick=()=>$("listModal").classList.remove("show");
  function resetBtn(){$("startTxt").innerHTML=L.callNext;$("btnStart").disabled=false;}
  $("btnSave").onclick=()=>{
    const list=parseNames($("names").value);if(!list.length)return toast(L.listEmpty);
    const changed=list.join("\n")!==S.students.join("\n");
    S.students=list;S.lanes=+$("lanes").value;S.duration=+$("dur").value;S.norepeat=$("norepeat").checked;if(changed)S.called=[];
    save();renderMeta();buildTrack();resetBtn();setVal("?");
    $("listModal").classList.remove("show");toast(L.saved(list.length));
  };
  $("btnReset").onclick=()=>{S.called=[];save();renderMeta();resetBtn();setVal("?");toast(L.resetOk);};
  $("btnFile").onclick=()=>$("file").click();
  function loadXLSX(){return new Promise((res,rej)=>{
    if(window.XLSX)return res();const s=document.createElement("script");
    s.src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";s.onload=res;s.onerror=()=>rej(new Error(L.xlsErr));document.head.appendChild(s);});}
  $("file").onchange=async e=>{
    const f=e.target.files[0];if(!f)return;e.target.value="";
    try{let names=[];
      if(/\.txt$/i.test(f.name))names=parseNames(await f.text());
      else{await loadXLSX();const wb=XLSX.read(await f.arrayBuffer(),{type:"array"});
        const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1});
        names=rows.map(r=>(r||[]).map(c=>String(c==null?"":c).trim()).find(c=>c&&isNaN(Number(c)))).filter(Boolean)
          .filter(s=>!/^(stt|họ và tên|họ tên|họ & tên|tên|danh sách.*|name|full ?name)$/i.test(s));}
      if(!names.length)return toast(L.fileNone);
      $("names").value=names.join("\n");countNames();toast(L.fileRead(names.length));
    }catch(err){toast(err.message||L.fileErr);}
  };

  /* ---------- khác ---------- */
  let tt;function toast(m){const t=$("toast");t.textContent=m;t.classList.add("show");clearTimeout(tt);tt=setTimeout(()=>t.classList.remove("show"),2600);}
  $("btnSound").onclick=()=>{soundOn=!soundOn;$("btnSound").textContent=soundOn?"🔔 "+L.soundOn:"🔕 "+L.soundOff;};
  $("btnFs").onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(root.requestFullscreen)root.requestFullscreen();};
  $("btnStart").onclick=startRace;
  const onKey=e=>{
    if(!root.isConnected||!root.getClientRects().length)return;
    if(e.code==="Space"&&!running&&!root.querySelector(".overlay.show")&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||"")){e.preventDefault();startRace();}
    if(e.code==="Escape")$("listModal").classList.remove("show");
  };
  document.addEventListener("keydown",onKey);
  if(opts.hideList)$("btnList").style.display="none";

  fit();buildTrack();renderMeta();fxLoop();
  return{
    start:startRace,
    reset(){$("btnReset").click();},
    setStudents(list){S.students=list.map(s=>String(s).trim()).filter(Boolean);S.called=[];save();renderMeta();buildTrack();resetBtn();setVal("?");},
    refresh(){ // web chủ gọi sau khi đóng hộp thoại / đổi lớp: dựng lượt đua mới
      if(running&&!awaitingHost)return;
      running=false;awaitingHost=false;pendingWinner=null;buildTrack();renderMeta();resetBtn();setVal("?");
    },
    getCalled(){return S.called.map(i=>S.students[i]);},
    destroy(){cancelAnimationFrame(raf);ro.disconnect();document.removeEventListener("keydown",onKey);holder.remove();}
  };
}

global.SantaRace={mount:mount};
})(window);
