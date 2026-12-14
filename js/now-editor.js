/* ─────────────────────────────────────────────────────────────
   NOW·STUDIO — CHẾ ĐỘ SỬA TRỰC TIẾP (mở bằng /sua hoặc thêm ?sua vào địa chỉ)

   Sửa website ngay trên trang chủ, như biên tập ảnh:
     · Rê chuột: khung ngắm vàng lướt theo ảnh/chữ đang chỉ vào.
     · Ảnh: kéo ảnh từ máy thả vào để thay (15–20 MB cũng được, tự nén ngay trên máy).
       Ảnh trong danh sách (Khoảnh khắc, Câu chuyện, Feedback) có thêm: đổi chỗ ‹ ›, thêm ＋, xoá,
       hoặc kéo ảnh này thả lên ảnh khác để đổi chỗ.
     · Chữ: bấm vào bất kỳ dòng chữ nào để gõ lại.
     · "Đăng lên website": ảnh + dữ liệu + chữ đi chung, 1–2 phút sau trang cập nhật.

   Biết mỗi thứ nằm ở đâu nhờ nhãn trong trang:
     img[data-cms-img="<phần>|<đường dẫn>"]   ảnh trong content/*.json
     [data-cms-txt="<phần>|<đường dẫn>"]       chữ do JS vẽ từ JSON (data-fmt: rich | plain)
     [data-cms="<target>"]                      chữ khai báo trong js/nowcms.schema.js
     [data-ed="eN"]                             chữ viết sẵn trong index.html (máy chủ sửa đúng khối đó)
   Website thường KHÔNG tải file này: chỉ nạp khi địa chỉ có ?sua.
   ───────────────────────────────────────────────────────────── */
(function () {
  if (window.NOWEditor) return;
  window.NOWEDIT_ON = true;
  var SCHEMA = window.NOWCMS_SCHEMA || { sections: {} };
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(.2,.8,.2,1)';
  var PHOTO_W = [2000, 1400, 900, 500];
  var FEED_W = [1600, 640];
  var INLINE = { EM: 1, I: 1, B: 1, STRONG: 1, SPAN: 1, SMALL: 1, CITE: 1, BR: 1, SUP: 1, SUB: 1, U: 1, MARK: 1 };
  var LISTS = { gallery: ['featured.images', 'editorial.images'], proofs: ['items'] };
  var RATIOS = ['2/3', '3/4', '4/5', '1/1', '5/4', '4/3', '3/2', '16/9'];

  /* ── chữ khai báo trong schema ── */
  var FIELDS = {};
  Object.keys(SCHEMA.sections).forEach(function (name) {
    (SCHEMA.sections[name].fields || []).forEach(function (f) {
      if (/^(text|lines|paragraphs|link)$/.test(f.type)) FIELDS[f.target] = { section: name, f: f };
    });
  });

  /* ═════════ dữ liệu: bản nháp của từng phần ═════════ */
  var docs = {};          // tên phần → { raw, base, path }
  var assets = {};        // blob: → { final, files:[{path, blob}], up:false }
  var shownAs = {};       // đường dẫn đã đăng → blob (để xem tiếp trong lúc website đang cập nhật)
  var htmlEdits = {};     // eN → html
  var srcEls = {};        // eN → phần tử trong index.html gốc
  var history = [];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function fieldsOf(raw) { return raw && raw.fields ? raw.fields : raw; }
  function getPath(o, p) { return String(p).split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function setPath(o, p, v) {
    var ks = String(p).split('.'), last = ks.pop();
    ks.forEach(function (k, i) { if (o[k] == null) o[k] = /^\d+$/.test(ks[i + 1] || last) ? [] : {}; o = o[k]; });
    o[last] = v;
  }
  var ready = Promise.all(Object.keys(SCHEMA.sections).map(function (name) {
    var p = SCHEMA.sections[name].source;
    if (!p) return null;
    return fetch('/' + p + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j) docs[name] = { raw: j, base: JSON.stringify(j), path: p }; }).catch(function () {});
  }).concat(fetch('/index.html?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
    new DOMParser().parseFromString(t, 'text/html').querySelectorAll('[data-ed]').forEach(function (e) { srcEls[e.getAttribute('data-ed')] = e; });
  }).catch(function () {})));

  function viewJSON(name) {               // bản để vẽ: đường dẫn vừa đăng → blob đang có trên máy
    var s = JSON.stringify(fieldsOf(docs[name].raw));
    Object.keys(shownAs).forEach(function (k) { s = s.split(JSON.stringify(k).slice(1, -1)).join(shownAs[k]); });
    return JSON.parse(s);
  }
  function rerender(name) {
    var d = docs[name]; if (!d) return;
    var f = viewJSON(name);
    if (name === 'gallery' && window.renderGallery) window.renderGallery(f);
    else if (name === 'proofs' && window.NOWPROOFS && NOWPROOFS.render) NOWPROOFS.render(f);
    else if (name === 'services' && window.NOWSERVICES) NOWSERVICES.paint(f);
    else if (name === 'social' && window.NOWSOCIAL) NOWSOCIAL.paint(f);
    else if (window.NOWCMS && !(SCHEMA.sections[name] || {}).external) {
      var raw = clone(d.raw); raw.fields = f;
      NOWCMS.render(name, NOWCMS.normalizeDoc(name, raw));
    }
  }
  function change(names, label, mutate, opts) {
    opts = opts || {};
    var before = names.map(function (n) { return JSON.stringify(docs[n].raw); });
    mutate.apply(null, names.map(function (n) { return fieldsOf(docs[n].raw); }));
    if (!opts.quiet) names.forEach(rerender);
    history.push({ label: label, undo: function () {
      names.forEach(function (n, i) { docs[n].raw = JSON.parse(before[i]); if (!opts.quiet) rerender(n); });
      if (opts.onUndo) opts.onUndo();
    } });
    refreshBar(true);
  }

  /* ═════════ giao diện ═════════ */
  var G = '#E8C48A';
  var css = [
    '@property --cms-a { syntax: "<angle>"; inherits: false; initial-value: 0deg; }',
    'body.cms-on .to-top, body.cms-on .zl-float, body.cms-on #scroll-hint { display: none !important; }',
    'body.cms-on [data-cms-img] { pointer-events: auto !important; -webkit-user-drag: none; cursor: pointer; }',
    'body.cms-on [data-ed], body.cms-on [data-cms-txt] { cursor: text; }',
    'body.cms-on.cms-dragging, body.cms-on.cms-dragging * { cursor: grabbing !important; user-select: none; }',
    'body.cms-on [contenteditable="true"] { outline: none; caret-color: ' + G + '; cursor: text; }',
    'body.cms-on [contenteditable="true"] [contenteditable="false"] { opacity: .55; }',
    '.cms-ui { font-family: "Be Vietnam Pro", system-ui, sans-serif; -webkit-font-smoothing: antialiased; }',
    /* khung ngắm */
    '#cms-frame { position: fixed; left: 0; top: 0; z-index: 2147482990; pointer-events: none; opacity: 0; border-radius: 4px;',
    '  transition: transform .34s ' + EASE + ', width .34s ' + EASE + ', height .34s ' + EASE + ', opacity .22s, background-color .3s, box-shadow .45s; will-change: transform; }',
    '#cms-frame.snap { transition: opacity .22s, background-color .3s, box-shadow .45s; }',
    '#cms-frame.on { opacity: 1; }',
    '#cms-frame::before { content: ""; position: absolute; inset: 0; border-radius: inherit; border: 1px solid rgb(232 196 138 / .55); box-shadow: 0 0 0 1px rgb(0 0 0 / .08), 0 14px 50px rgb(0 0 0 / .22); opacity: 0; transition: opacity .3s; }',
    '#cms-frame.img::before { opacity: 1; }',
    '#cms-frame .c { position: absolute; width: 22px; height: 22px; border: 2.5px solid ' + G + '; opacity: 0; transition: transform .42s cubic-bezier(.3,1.5,.5,1), opacity .25s, width .3s, height .3s; filter: drop-shadow(0 1px 2px rgb(0 0 0 / .35)); }',
    '#cms-frame .tl { left: -3px; top: -3px; border-right: 0; border-bottom: 0; border-top-left-radius: 7px; transform: translate(-10px,-10px); }',
    '#cms-frame .tr { right: -3px; top: -3px; border-left: 0; border-bottom: 0; border-top-right-radius: 7px; transform: translate(10px,-10px); }',
    '#cms-frame .bl { left: -3px; bottom: -3px; border-right: 0; border-top: 0; border-bottom-left-radius: 7px; transform: translate(-10px,10px); }',
    '#cms-frame .br { right: -3px; bottom: -3px; border-left: 0; border-top: 0; border-bottom-right-radius: 7px; transform: translate(10px,10px); }',
    '#cms-frame.on.img .c { opacity: 1; transform: none; }',
    '#cms-frame.drop .c { width: 34px; height: 34px; }',
    '#cms-frame.drop { box-shadow: 0 0 0 100vmax rgb(10 9 8 / .52); }',
    '#cms-frame.text { background: rgb(232 196 138 / .10); border-radius: 8px; }',
    '#cms-frame::after { content: ""; position: absolute; left: 6px; right: 6px; bottom: -1px; height: 2px; border-radius: 2px; background: ' + G + '; transform: scaleX(0); transform-origin: left; transition: transform .5s ' + EASE + '; }',
    '#cms-frame.on.text::after { transform: scaleX(1); }',
    '#cms-frame.editing { background: rgb(232 196 138 / .07); box-shadow: 0 0 0 1.5px rgb(232 196 138 / .9), 0 0 0 7px rgb(232 196 138 / .14); }',
    '#cms-frame.editing::after { opacity: 0; }',
    '#cms-tag { position: absolute; left: 0; top: -8px; translate: 0 -100%; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; padding: 5px 10px; border-radius: 7px; background: ' + G + '; color: #17130F;',
    '  font: 600 11.5px/1 "Be Vietnam Pro", system-ui, sans-serif; letter-spacing: .01em; box-shadow: 0 6px 18px rgb(0 0 0 / .22); opacity: 0; transform: translateY(6px); transition: opacity .25s .05s, transform .35s ' + EASE + ' .05s; }',
    '#cms-frame.on #cms-tag { opacity: 1; transform: none; }',
    '#cms-frame.tagin #cms-tag { top: 10px; left: 10px; translate: 0 0; }',
    '#cms-frame.editing #cms-tag, #cms-frame.drop #cms-tag { opacity: 0; }',
    '#cms-hint { position: absolute; left: 50%; top: 50%; translate: -50% -50%; white-space: nowrap; padding: 12px 18px; border-radius: 999px; background: rgb(18 17 15 / .88); color: #fff;',
    '  font: 600 14px/1.2 "Be Vietnam Pro", system-ui, sans-serif; backdrop-filter: blur(10px); opacity: 0; scale: .9; transition: opacity .2s, scale .35s cubic-bezier(.3,1.5,.5,1); }',
    '#cms-frame.drop #cms-hint, #cms-frame.swap #cms-hint { opacity: 1; scale: 1; }',
    /* nút trên ảnh */
    '#cms-pill { position: absolute; left: 50%; bottom: 14px; translate: -50% 0; display: flex; gap: 2px; padding: 5px; border-radius: 999px; background: rgb(18 17 15 / .84);',
    '  backdrop-filter: blur(14px) saturate(1.4); box-shadow: 0 10px 34px rgb(0 0 0 / .35), 0 0 0 1px rgb(255 255 255 / .08); pointer-events: auto; opacity: 0; transform: translateY(8px) scale(.96); transition: opacity .22s, transform .38s ' + EASE + '; }',
    '#cms-frame.on.img:not(.drop):not(.swap) #cms-pill { opacity: 1; transform: none; }',
    '#cms-frame:not(.on) #cms-pill, #cms-frame.text #cms-pill, #cms-frame.drop #cms-pill, #cms-frame.swap #cms-pill { pointer-events: none; }',
    '#cms-frame.below #cms-pill { bottom: -10px; translate: -50% 100%; }',
    '#cms-pill button { all: unset; box-sizing: border-box; height: 36px; min-width: 36px; padding: 0 9px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; color: #F4EEE6; cursor: pointer;',
    '  font: 600 12.5px/1 "Be Vietnam Pro", system-ui, sans-serif; transition: background .18s, color .18s, transform .18s; opacity: 0; transform: translateY(5px); }',
    '#cms-frame.on.img #cms-pill button { opacity: 1; transform: none; transition: background .18s, color .18s, opacity .25s calc(var(--k) * 40ms + 60ms), transform .4s ' + EASE + ' calc(var(--k) * 40ms + 60ms); }',
    '#cms-pill button:hover { background: rgb(255 255 255 / .13); }',
    '#cms-pill button:active { transform: scale(.92); }',
    '#cms-pill button.main { background: ' + G + '; color: #17130F; padding: 0 14px 0 11px; }',
    '#cms-pill button.main:hover { background: #F4D7A6; }',
    '#cms-pill button.del:hover { background: #C4553D; color: #fff; }',
    '#cms-pill [hidden] { display: none !important; }',
    '#cms-pill svg { width: 17px; height: 17px; flex: none; }',
    '#cms-pill .sep { width: 1px; margin: 8px 3px; background: rgb(255 255 255 / .16); }',
    '#cms-frame.narrow #cms-pill button.main span { display: none; }',
    '#cms-frame.narrow #cms-pill button.main { padding: 0 9px; }',
    /* đang nén */
    '.cms-busy { position: fixed; z-index: 2147482991; pointer-events: none; border-radius: 6px; display: grid; place-items: center; background: rgb(10 9 8 / .38); backdrop-filter: blur(3px) saturate(.5); animation: cms-in .25s; }',
    '.cms-busy::before { content: ""; position: absolute; inset: 0; padding: 3px; border-radius: inherit; background: conic-gradient(from var(--cms-a), transparent 0 62%, ' + G + ' 88%, #fff 92%, transparent 96%);',
    '  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; animation: cms-spin 1.05s linear infinite; }',
    '.cms-busy span { padding: 10px 16px; border-radius: 999px; background: rgb(18 17 15 / .82); color: #fff; font: 600 13px/1.2 "Be Vietnam Pro", system-ui, sans-serif; }',
    '@keyframes cms-spin { to { --cms-a: 360deg; } }',
    '@keyframes cms-in { from { opacity: 0; } }',
    '.cms-float { position: fixed; z-index: 2147482995; pointer-events: none; padding: 9px 15px; border-radius: 999px; background: #F7F2EA; color: #17130F; font: 700 13px/1 "Be Vietnam Pro", system-ui, sans-serif; box-shadow: 0 12px 30px rgb(0 0 0 / .3); white-space: nowrap; }',
    '.cms-float b { color: #2f7a4b; }',
    '.cms-shine { position: fixed; z-index: 2147482992; pointer-events: none; overflow: hidden; border-radius: 4px; }',
    '.cms-shine i { position: absolute; inset: -20% -60%; background: linear-gradient(105deg, transparent 38%, rgb(255 246 225 / .55) 50%, transparent 62%); }',
    /* kéo đổi chỗ */
    '#cms-ghost { position: fixed; left: 0; top: 0; z-index: 2147483003; pointer-events: none; width: 150px; border-radius: 10px; overflow: hidden; background: #222 center / cover;',
    '  box-shadow: 0 30px 60px rgb(0 0 0 / .45), 0 0 0 2px ' + G + '; opacity: .96; }',
    '.cms-lifted { opacity: .28 !important; filter: grayscale(.6) !important; transition: opacity .2s, filter .2s; }',
    /* thanh dưới */
    '#cms-bar { position: fixed; z-index: 2147483000; left: 50%; bottom: 18px; translate: -50% 0; display: flex; align-items: center; gap: 10px;',
    '  padding: 8px 8px 8px 16px; border-radius: 999px; background: rgb(18 17 15 / .94); color: #F4EEE6; box-shadow: 0 18px 50px rgb(0 0 0 / .38), 0 0 0 1px rgb(255 255 255 / .08);',
    '  font: 500 13px/1.2 "Be Vietnam Pro", system-ui, sans-serif; backdrop-filter: blur(14px); max-width: calc(100vw - 24px); animation: cms-up .6s ' + EASE + '; }',
    '@keyframes cms-up { from { transform: translateY(30px); opacity: 0; } }',
    '#cms-bar .dot { width: 8px; height: 8px; border-radius: 50%; background: ' + G + '; box-shadow: 0 0 0 4px rgb(232 196 138 / .18); flex: none; animation: cms-pulse 2.4s ease-in-out infinite; }',
    '@keyframes cms-pulse { 50% { box-shadow: 0 0 0 7px rgb(232 196 138 / .05); } }',
    '#cms-bar .hint { color: rgb(244 238 230 / .72); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '#cms-bar .hint b { color: #fff; font-weight: 600; }',
    '#cms-bar button { font: inherit; border: 0; cursor: pointer; border-radius: 999px; padding: 10px 16px; white-space: nowrap; transition: background .18s, transform .18s; }',
    '#cms-bar button:active { transform: scale(.95); }',
    '#cms-bar .ghost { background: rgb(255 255 255 / .08); color: #F4EEE6; }',
    '#cms-bar a.guide { font: inherit; text-decoration: none; border-radius: 999px; padding: 10px 16px; white-space: nowrap; background: rgb(255 255 255 / .08); color: #F4EEE6; font-weight: 600; transition: background .18s; }',
    '#cms-bar a.guide:hover { background: rgb(255 255 255 / .16); }',
    '#cms-bar .ghost:hover { background: rgb(255 255 255 / .16); }',
    '#cms-bar .ghost[disabled] { opacity: .35; cursor: default; }',
    '#cms-bar .go { background: ' + G + '; color: #17130F; font-weight: 700; display: flex; align-items: center; gap: 8px; position: relative; }',
    '#cms-bar .go:hover { background: #F2D3A0; }',
    '#cms-bar .go[disabled] { background: rgb(255 255 255 / .12); color: rgb(244 238 230 / .5); cursor: default; }',
    '#cms-bar .go i { font-style: normal; min-width: 20px; height: 20px; padding: 0 6px; border-radius: 10px; background: #17130F; color: ' + G + '; font-size: 11px; display: grid; place-items: center; }',
    '#cms-bar .go[disabled] i { display: none; }',
    '#cms-bar .more { width: 38px; height: 38px; padding: 0; display: grid; place-items: center; font-size: 18px; line-height: 1; }',
    '#cms-menu { position: fixed; z-index: 2147483001; right: 12px; bottom: 78px; min-width: 250px; padding: 8px; border-radius: 14px; background: rgb(18 17 15 / .97); color: #F4EEE6;',
    '  font: 500 13px/1.3 "Be Vietnam Pro", system-ui, sans-serif; box-shadow: 0 18px 50px rgb(0 0 0 / .4); display: none; transform-origin: bottom right; }',
    '#cms-menu.on { display: block; animation: cms-pop .25s ' + EASE + '; }',
    '@keyframes cms-pop { from { opacity: 0; transform: scale(.94) translateY(6px); } }',
    '#cms-menu p { margin: 6px 10px 4px; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: rgb(244 238 230 / .5); }',
    '#cms-menu a, #cms-menu button { display: block; width: 100%; text-align: left; padding: 9px 10px; border-radius: 8px; color: inherit; text-decoration: none; background: none; border: 0; font: inherit; cursor: pointer; }',
    '#cms-menu a:hover, #cms-menu button:hover { background: rgb(255 255 255 / .08); }',
    /* thông báo */
    '#cms-toast { position: fixed; z-index: 2147483002; left: 50%; bottom: 84px; translate: -50% 14px; opacity: 0; transition: opacity .25s, translate .4s ' + EASE + '; pointer-events: none;',
    '  display: flex; align-items: center; gap: 12px; padding: 11px 12px 11px 16px; border-radius: 14px; background: #F7F2EA; color: #17130F; font: 500 13.5px/1.4 "Be Vietnam Pro", system-ui, sans-serif;',
    '  box-shadow: 0 12px 40px rgb(0 0 0 / .3); max-width: min(560px, calc(100vw - 32px)); }',
    '#cms-toast.on { opacity: 1; translate: -50% 0; pointer-events: auto; }',
    '#cms-toast.bad { background: #3a1d17; color: #FFD9CF; }',
    '#cms-toast button { flex: none; border: 0; border-radius: 999px; padding: 7px 13px; background: #17130F; color: #fff; font: 600 12.5px/1 "Be Vietnam Pro", system-ui, sans-serif; cursor: pointer; }',
    '#cms-toast:not(.act) { padding-right: 16px; } #cms-toast:not(.act) button { display: none; }',
    /* thanh nhỏ khi gõ chữ */
    '#cms-tbar { position: fixed; z-index: 2147483001; left: 0; top: 0; display: flex; gap: 2px; padding: 4px; border-radius: 10px; background: rgb(18 17 15 / .92); box-shadow: 0 10px 30px rgb(0 0 0 / .35);',
    '  opacity: 0; pointer-events: none; transform: translateY(6px); transition: opacity .2s; }',
    '#cms-tbar.on { opacity: 1; pointer-events: auto; }',
    '#cms-tbar button { all: unset; height: 30px; padding: 0 11px; border-radius: 7px; color: #F4EEE6; font: 600 12.5px/30px "Be Vietnam Pro", system-ui, sans-serif; cursor: pointer; }',
    '#cms-tbar button:hover { background: rgb(255 255 255 / .12); }',
    '#cms-tbar button.it { font: italic 600 15px/30px "Cormorant Garamond", Georgia, serif; }',
    '#cms-tbar button.hl span { background: linear-gradient(transparent 55%, rgb(232 196 138 / .55) 55%); padding: 0 2px; }',
    '#cms-tbar button.ok { background: ' + G + '; color: #17130F; }',
    '#cms-tbar button[hidden] { display: none; }',
    '#cms-tbar .tip { padding: 0 8px 0 6px; color: rgb(244 238 230 / .5); font: 500 11.5px/30px "Be Vietnam Pro", system-ui, sans-serif; white-space: nowrap; }',
    /* hộp hỏi, hướng dẫn */
    '#cms-ask { position: fixed; inset: 0; z-index: 2147483005; display: grid; place-items: center; background: rgb(10 9 8 / .45); backdrop-filter: blur(4px); animation: cms-in .2s; }',
    '#cms-ask > div { width: min(420px, calc(100vw - 32px)); padding: 22px 22px 18px; border-radius: 18px; background: #F7F2EA; color: #17130F; box-shadow: 0 30px 80px rgb(0 0 0 / .4); animation: cms-pop .3s ' + EASE + '; font: 400 14px/1.55 "Be Vietnam Pro", system-ui, sans-serif; }',
    '#cms-ask h3 { margin: 0 0 8px; font: 400 24px/1.15 "Cormorant Garamond", Georgia, serif; }',
    '#cms-ask p { margin: 0 0 18px; color: #4e463e; }',
    '#cms-ask footer { display: flex; justify-content: flex-end; gap: 8px; }',
    '#cms-ask button { border: 0; border-radius: 999px; padding: 10px 18px; font: 600 13px/1 "Be Vietnam Pro", system-ui, sans-serif; cursor: pointer; background: rgb(23 19 15 / .07); color: #17130F; }',
    '#cms-ask button.yes { background: #17130F; color: #fff; }',
    '#cms-photo-ask { position: fixed; inset: 0; z-index: 2147483006; display: grid; place-items: center; background: rgb(10 9 8 / .55); backdrop-filter: blur(5px); }',
    '#cms-photo-ask > div { width: min(940px, calc(100vw - 28px)); max-height: min(760px, calc(100vh - 28px)); overflow: auto; padding: 24px; border-radius: 18px; background: #F7F2EA; color: #17130F; box-shadow: 0 30px 80px rgb(0 0 0 / .4); }',
    '#cms-photo-ask h3 { margin: 0 0 6px; font: 400 28px/1.1 "Cormorant Garamond", Georgia, serif; } #cms-photo-ask p { margin: 0 0 16px; color: #6d6359; }',
    '#cms-photo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 11px; }',
    '#cms-photo-grid button { border: 1px solid rgb(23 19 15 / .14); border-radius: 10px; padding: 6px; background: #fff; text-align: left; cursor: pointer; } #cms-photo-grid button:hover { border-color: #C8A36B; box-shadow: 0 0 0 1px #C8A36B; }',
    '#cms-photo-grid img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; display: block; border-radius: 6px; } #cms-photo-grid b { display:block; margin-top:6px; font: 600 11px/1.3 "Be Vietnam Pro",sans-serif; } #cms-photo-grid small { display:block; color:#8a7d70; font: 10px/1.3 "Be Vietnam Pro",sans-serif; }',
    '#cms-coach { position: fixed; z-index: 2147483001; left: 18px; top: 84px; width: min(350px, calc(100vw - 36px)); padding: 18px 18px 14px; border-radius: 16px;',
    '  background: #F7F2EA; color: #17130F; font: 400 13.5px/1.5 "Be Vietnam Pro", system-ui, sans-serif; box-shadow: 0 20px 60px rgb(0 0 0 / .35); animation: cms-pop .45s ' + EASE + '; }',
    '#cms-coach h3 { margin: 0 0 10px; font: 400 23px/1.1 "Cormorant Garamond", Georgia, serif; }',
    '#cms-coach ol { margin: 0 0 12px; padding-left: 20px; } #cms-coach li { margin: 6px 0; }',
    '#cms-coach button { border: 0; border-radius: 999px; padding: 9px 16px; background: #17130F; color: #fff; font: 600 12.5px/1 "Be Vietnam Pro", system-ui, sans-serif; cursor: pointer; }',
    '.cms-spark { position: fixed; z-index: 2147483004; width: 7px; height: 7px; border-radius: 50%; background: ' + G + '; pointer-events: none; }',
    '@media (max-width: 760px) { #cms-bar .hint { display: none; } #cms-bar { padding-left: 12px; bottom: 12px; } #cms-coach { top: 72px; left: 12px; } #cms-tbar .tip { display: none; } }',
    '@media (prefers-reduced-motion: reduce) { #cms-frame, #cms-frame .c, #cms-pill, #cms-pill button { transition-duration: .01s !important; } }'
  ].join('\n');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  document.body.classList.add('cms-on');

  function h(tag, attrs, html) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (html != null) e.innerHTML = html;
    return e;
  }
  function escAttr(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function escText(v) { return escAttr(v); }
  var I = {
    swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3 16 5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.6"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6 8.5 12l6 6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9.5 6 6 6-6 6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    del: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9.5 7V4.8h5V7M6.5 7l1 12.2h9l1-12.2M10.2 10.5v5.6M13.8 10.5v5.6"/></svg>'
  };
  var frame = h('div', { id: 'cms-frame', class: 'cms-ui snap', 'aria-hidden': 'true' },
    '<i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i><span id="cms-tag"></span><span id="cms-hint"></span>' +
    '<div id="cms-pill">' +
      '<button type="button" class="main" data-op="replace" style="--k:0" title="Chọn ảnh khác từ máy">' + I.swap + '<span>Thay ảnh</span></button>' +
      '<i class="sep" data-list></i>' +
      '<button type="button" data-op="prev" data-list style="--k:1" title="Đưa lên trước">' + I.left + '</button>' +
      '<button type="button" data-op="next" data-list style="--k:2" title="Đưa ra sau">' + I.right + '</button>' +
      '<button type="button" data-op="add" data-list style="--k:3" title="Thêm ảnh ngay sau ảnh này">' + I.plus + '</button>' +
      '<button type="button" class="del" data-op="del" data-list style="--k:4" title="Xoá ảnh này">' + I.del + '</button>' +
    '</div>');
  var tagEl = frame.querySelector('#cms-tag'), hintEl = frame.querySelector('#cms-hint'), pill = frame.querySelector('#cms-pill');
  var bar = h('div', { id: 'cms-bar', class: 'cms-ui', role: 'toolbar', 'aria-label': 'Chế độ sửa website' },
    '<span class="dot" aria-hidden="true"></span>' +
    '<span class="hint"><b>Đang sửa.</b> Rê chuột vào ảnh hoặc chữ bất kỳ</span>' +
    '<a class="guide" href="/admin/guide.html" target="_blank" rel="noopener" title="Mở nơi viết bài Wedding Guide">✍ Wedding Guide</a>' +
    '<button type="button" class="ghost" data-act="undo" disabled title="Hoàn tác (Cmd/Ctrl + Z)">↶ Hoàn tác</button>' +
    '<button type="button" class="go" data-act="publish" disabled title="Cmd/Ctrl + S">Đăng lên website <i>0</i></button>' +
    '<button type="button" class="ghost more" data-act="menu" aria-label="Thêm" aria-haspopup="true">⋯</button>');
  var adminLinks = Object.keys(SCHEMA.sections).filter(function (n) { return SCHEMA.sections[n].admin; }).map(function (n) {
    var s = SCHEMA.sections[n]; return '<a href="/admin/' + s.admin + '" target="_blank" rel="noopener">' + s.title + '</a>';
  }).join('');
  var menu = h('div', { id: 'cms-menu', class: 'cms-ui', role: 'menu' },
    '<button type="button" data-act="discard">Bỏ hết thay đổi chưa đăng</button>' +
    '<a href="/admin/guide.html" target="_blank" rel="noopener" style="font-weight:600">✍ Viết bài Wedding Guide</a>' +
    '<button type="button" data-act="help">Xem lại hướng dẫn</button>' +
    '<button type="button" data-act="exit">Thoát chế độ sửa</button>' +
    (adminLinks ? '<p>Quản lý chi tiết (trang cũ)</p>' + adminLinks : ''));
  var toastEl = h('div', { id: 'cms-toast', class: 'cms-ui', role: 'status', 'aria-live': 'polite' }, '<span></span><button type="button"></button>');
  var tbar = h('div', { id: 'cms-tbar', class: 'cms-ui' }, '<button type="button" class="it" data-t="it" title="In nghiêng màu nhấn (Cmd/Ctrl + I)">I</button><button type="button" class="hl" data-t="hl" title="Gạch nét bút dạ cho ý chính (Cmd/Ctrl + H)"><span>Gạch ý chính</span></button><span class="tip">Enter: xong · Shift+Enter: xuống dòng · Esc: huỷ</span><button type="button" class="ok" data-t="ok">Xong</button>');
  var picker = h('input', { type: 'file', accept: 'image/*', hidden: '' });
  [frame, bar, menu, toastEl, tbar, picker].forEach(function (e) { document.body.appendChild(e); });
  var btnUndo = bar.querySelector('[data-act="undo"]'), btnGo = bar.querySelector('[data-act="publish"]');

  var toastT = 0, toastFn = null;
  function toast(msg, o) {
    o = o || {};
    toastEl.firstChild.innerHTML = msg;
    toastEl.classList.toggle('bad', !!o.bad); toastEl.classList.toggle('act', !!o.action);
    toastFn = o.action ? o.action.fn : null;
    if (o.action) toastEl.lastChild.textContent = o.action.label;
    toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, o.ms || 3600);
  }
  toastEl.lastChild.addEventListener('click', function () { toastEl.classList.remove('on'); if (toastFn) toastFn(); });
  var lastN = 0, busy = false;
  function refreshBar(bump) {
    var n = history.length;
    btnGo.disabled = !n || busy; btnGo.querySelector('i').textContent = n;
    btnUndo.disabled = !n || busy;
    if (bump && n > lastN && !RM) btnGo.querySelector('i').animate([{ transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    lastN = n;
  }
  function isUI(el) { return !!(el && el.closest && el.closest('#cms-bar, #cms-menu, #cms-toast, #cms-coach, #cms-tbar, #cms-ask, #cms-photo-ask, #cms-pill, #nowcms-auth-overlay')); }
  function ask(title, text, yes, no) {
    return new Promise(function (res) {
      var a = h('div', { id: 'cms-ask', class: 'cms-ui', role: 'dialog', 'aria-modal': 'true' },
        '<div><h3>' + title + '</h3><p>' + text + '</p><footer><button type="button" data-v="0">' + (no || 'Thôi') + '</button><button type="button" class="yes" data-v="1">' + yes + '</button></footer></div>');
      document.body.appendChild(a); a.querySelector('.yes').focus();
      a.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b && e.target !== a) return;
        a.remove(); res(!!b && b.getAttribute('data-v') === '1');
      });
    });
  }
  function coach(force) {
    if (!force && localStorage.getItem('nowcms.sua.coach2')) return;
    var c = h('div', { id: 'cms-coach', class: 'cms-ui', role: 'dialog', 'aria-label': 'Hướng dẫn' },
      '<h3>Sửa website như sửa ảnh</h3><ol>' +
      '<li><b>Thay ảnh:</b> kéo ảnh từ máy (Capture One, Photoshop… 20 MB cũng được) thả thẳng vào tấm muốn thay.</li>' +
      '<li><b>Thêm, xoá, đổi chỗ:</b> rê chuột vào ảnh, các nút hiện ra ngay trên ảnh. Hoặc kéo một ảnh thả lên ảnh khác để đổi chỗ.</li>' +
      '<li><b>Sửa chữ:</b> bấm vào bất kỳ dòng chữ nào và gõ. Bôi đen ý chính rồi bấm <b>Gạch ý chính</b> để tô nét bút dạ.</li>' +
      '<li><b>Đăng lên website</b> ở thanh dưới cùng. 1–2 phút sau mọi người sẽ thấy.</li></ol>' +
      '<p style="margin:0 0 12px;color:#6d6359;font-size:12.5px">Ảnh tự nén ngay trên máy: nét nhất mà nhẹ nhất. Ảnh gốc không bị gửi đi. Lỡ tay thì bấm Hoàn tác.</p>' +
      '<button type="button">Bắt đầu</button>');
    document.body.appendChild(c);
    c.querySelector('button').onclick = function () { localStorage.setItem('nowcms.sua.coach2', '1'); c.remove(); };
  }

  /* ═════════ tìm thứ đang nằm dưới con trỏ ═════════ */
  function faded(el) {
    for (var k = 0; el && k < 6; k++, el = el.parentElement) {
      var cs = getComputedStyle(el);
      if (+cs.opacity < 0.15 || cs.visibility === 'hidden') return true;
    }
    return false;
  }
  function textInfo(el) {
    var t = el.closest && el.closest('[data-cms-txt], [data-ed], [data-cms]');
    if (!t || t.tagName === 'IMG') return null;
    if (t.hasAttribute('data-cms-txt')) {
      var p = t.getAttribute('data-cms-txt').split('|');
      return { el: t, kind: 'json', section: p[0], path: p[1], fmt: t.getAttribute('data-fmt') || 'rich', sel: '[data-cms-txt="' + t.getAttribute('data-cms-txt') + '"]' };
    }
    if (t.hasAttribute('data-cms')) {
      var d = FIELDS[t.getAttribute('data-cms')]; if (!d) return null;
      var ty = d.f.type;
      return { el: t, kind: 'json', section: d.section, path: ty === 'link' ? d.f.key + '.label' : d.f.key, field: d.f,
        fmt: ty === 'link' ? 'plain' : ty === 'text' ? (d.f.multiline ? 'rich' : 'line') : ty, sel: '[data-cms="' + t.getAttribute('data-cms') + '"]' };
    }
    return { el: t, kind: 'html', id: t.getAttribute('data-ed'), fmt: 'html', sel: '[data-ed="' + t.getAttribute('data-ed') + '"]' };
  }
  function targetAt(x, y) {
    var stack = document.elementsFromPoint(x, y);
    for (var i = 0; i < stack.length; i++) {
      var e = stack[i];
      if (e === frame || frame.contains(e)) { if (pill.contains(e)) return 'keep'; continue; }
      if (isUI(e)) return null;
      if (e.tagName === 'IMG' && e.hasAttribute('data-cms-img')) { if (!faded(e)) return { kind: 'img', el: e }; continue; }
      if (e.closest && e.closest('[data-cms-img]') && e.tagName !== 'IMG') continue;
      var t = textInfo(e);
      if (t && !faded(t.el) && t.el.textContent.trim()) return { kind: 'text', el: t.el, info: t };
    }
    return null;
  }
  function visibleRect(el, pad) {
    var r = el.getBoundingClientRect(), vw = innerWidth, vh = innerHeight; pad = pad || 0;
    var l = Math.max(2, r.left - pad), t = Math.max(2, r.top - pad), rr = Math.min(vw - 2, r.right + pad), b = Math.min(vh - 2, r.bottom + pad);
    if (rr - l < 10 || b - t < 10) return null;
    return { left: l, top: t, width: rr - l, height: b - t };
  }

  /* ── ảnh này thuộc danh sách nào ── */
  function keyOf(img) { var k = (img.getAttribute('data-cms-img') || '').split('|'); return { section: k[0], path: k[1] || '' }; }
  function listOf(k) {
    var m = /^(.*)\.(\d+)$/.exec(k.path);
    if (!m || (LISTS[k.section] || []).indexOf(m[1]) < 0) return null;
    return { section: k.section, arr: m[1], i: +m[2] };
  }
  function placeName(k) {
    var p = k.path;
    if (k.section === 'gallery') return p.indexOf('featured') === 0 ? 'Khoảnh khắc đáng giữ' : 'Câu chuyện';
    if (k.section === 'proofs') return 'Feedback';
    if (k.section === 'page') return p.indexOf('atelier') === 0 ? (/\.bg$/.test(p) ? 'Ảnh nền · Từng chi tiết' : 'Từng chi tiết') : 'Ảnh cuối trang';
    if (k.section === 'hero') return 'Đầu trang';
    return 'Ảnh';
  }

  /* ═════════ khung ngắm ═════════ */
  var shown = null, pinned = null, hideT = 0;
  function place(r) { frame.style.transform = 'translate3d(' + r.left + 'px,' + r.top + 'px,0)'; frame.style.width = r.width + 'px'; frame.style.height = r.height + 'px'; }
  function showFrame(tg, mode) {
    clearTimeout(hideT);
    if (!tg || (editing && tg.el === editing.el && mode !== 'editing')) return hideFrame();
    var pad = tg.kind === 'text' ? 7 : 0, r = visibleRect(tg.el, pad);
    if (!r) return hideFrame();
    var fresh = !frame.classList.contains('on');
    if (fresh) frame.classList.add('snap');
    place(r);
    if (fresh) { frame.offsetWidth; frame.classList.remove('snap'); }
    var cls = ['on', tg.kind === 'text' ? 'text' : 'img'];
    if (mode) cls.push(mode);
    if (r.top < 44) cls.push('tagin');
    if (tg.kind === 'img') {
      if (r.width < 260) cls.push('narrow');
      if (r.height < 120 || r.width < 190) cls.push('below');
    }
    frame.className = 'cms-ui ' + cls.join(' ');
    if (!shown || shown.el !== tg.el || shown.kind !== tg.kind) {
      var k = tg.kind === 'img' ? keyOf(tg.el) : null, isList = !!(k && listOf(k));
      tagEl.innerHTML = tg.kind === 'img' ? placeName(k) : '✎ Bấm để sửa chữ';
      pill.querySelectorAll('[data-list]').forEach(function (b) { b.hidden = !isList; });
    }
    shown = tg;
  }
  function hideFrame() {
    if (pinned && !editing) return;
    frame.classList.remove('on'); shown = null;
  }
  function setHint(t) { hintEl.innerHTML = t; }

  var mx = -1, my = -1, raf = 0, touchy = false;
  function track() {
    raf = 0;
    if (dragging || busy) return;
    if (editing) { showFrame({ kind: 'text', el: editing.el }, 'editing'); placeTbar(); return; }
    if (pinned) { if (document.contains(pinned.el)) showFrame(pinned); else { pinned = null; hideFrame(); } return; }
    if (mx < 0) return;
    var tg = targetAt(mx, my);
    if (tg === 'keep') { if (shown) showFrame(shown); return; }
    if (tg) showFrame(tg); else { clearTimeout(hideT); hideT = setTimeout(hideFrame, 90); }
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(track); }
  addEventListener('pointermove', function (e) { touchy = e.pointerType === 'touch'; if (touchy) return; mx = e.clientX; my = e.clientY; schedule(); }, { passive: true });
  addEventListener('scroll', function () {
    frame.classList.add('snap'); clearTimeout(frame.__s); frame.__s = setTimeout(function () { frame.classList.remove('snap'); }, 140);
    schedule();
  }, { passive: true });
  addEventListener('resize', schedule, { passive: true });
  document.addEventListener('mouseleave', function () { mx = -1; if (!pinned) hideFrame(); });

  /* ═════════ bấm ═════════ */
  var pickFor = null, pickMode = 'replace', swallowClick = false;
  document.addEventListener('click', function (e) {
    if (isUI(e.target)) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (a && !(/^#/.test(a.getAttribute('href')) && !editing)) e.preventDefault();
    if (swallowClick) { swallowClick = false; e.preventDefault(); e.stopPropagation(); return; }
    if (editing && editing.el.contains(e.target)) { e.stopPropagation(); return; }
    var tg = targetAt(e.clientX, e.clientY);
    if (tg === 'keep') return;
    if (tg) { e.preventDefault(); e.stopPropagation(); }
    if (editing && (!tg || tg.el !== editing.el)) endText();
    if (!tg) { if (pinned) { pinned = null; hideFrame(); } return; }
    if (tg.kind === 'img') {
      if (touchy && (!pinned || pinned.el !== tg.el)) { pinned = tg; showFrame(tg); return; }   // điện thoại: chạm lần đầu để hiện nút
      openPicker(tg.el, 'replace');
    } else startText(tg.info, e.clientX, e.clientY);
  }, true);
  addEventListener('pointerdown', function (e) { touchy = e.pointerType === 'touch'; }, { capture: true, passive: true });
  function openPicker(img, mode) {
    if (img._cmsBusy) return;
    if (mode === 'replace') return openFeaturedPicker(img);
    pickFor = img; pickMode = mode; picker.multiple = mode === 'add'; picker.value = ''; picker.click();
  }
  var featuredPhotosPromise;
  function openFeaturedPicker(img) {
    if (!featuredPhotosPromise) featuredPhotosPromise = Promise.all([
      fetch('/content/gallery.json?t=' + Date.now()).then(function (r) { return r.json(); }),
      fetch('/content/guide.json?t=' + Date.now()).then(function (r) { return r.json(); }),
      fetch('/content/blog.json?t=' + Date.now()).then(function (r) { return r.json(); })
    ]).then(function (all) {
      var g = all[0], guide = all[1], blog = all[2], out = [];
      function candidateSrc(src) {
        if (!src) return '';
        if (/^(https?:|data:|blob:|\/)/.test(src)) return src;
        return /^media\/blog\//.test(src) ? 'https://www.nowstudio.vn/' + src : '/' + src;
      }
      function add(x, source, article, score) {
        if (x && x.src) out.push({ src: candidateSrc(x.src), alt: x.alt || article || 'Ảnh NOW Studio', source: source, article: article || '', score: score });
      }
      (g.fields && g.fields.featured && g.fields.featured.images || []).forEach(function (x) { add(x, 'Gallery', '', 9); });
      (g.fields && g.fields.editorial && g.fields.editorial.images || []).forEach(function (x) { add(x, 'Gallery', '', 8); });
      (guide.articles || []).forEach(function (a) {
        add({ src: a.featuredImage && a.featuredImage.url, alt: a.title }, 'Wedding Guide', a.title, 8);
        (a.galleryImages || []).forEach(function (x) { add({ src: x.url || x.src, alt: x.alt || a.title }, 'Wedding Guide', a.title, 8); });
        (a.content || []).forEach(function (block) {
          (block.images || []).forEach(function (x) { add({ src: x.url || x.src, alt: x.alt || a.title }, 'Wedding Guide', a.title, 8); });
        });
      });
      (blog.posts || []).filter(function (p) { return p.status !== 'hidden'; }).forEach(function (p) {
        add({ src: p.cover, alt: p.title }, 'Wedding Guide · đã đăng', p.title, 8);
        (p.blocks || []).forEach(function (block) {
          if (block.t === 'img' && block.src) add({ src: block.src, alt: block.alt || p.title }, 'Wedding Guide · đã đăng', p.title, 8);
        });
      });
      try {
        var localGuide = JSON.parse(localStorage.getItem('nowBlog.v1') || '{}');
        Object.keys(localGuide.drafts || {}).forEach(function (id) {
          var draft = localGuide.drafts[id], title = draft.title || 'Bài Wedding Guide đang viết';
          add({ src: draft.cover, alt: title }, 'Wedding Guide · bản nháp', title, 8);
          (draft.blocks || []).forEach(function (block) {
            if (block.t === 'img' && block.src) add({ src: block.src, alt: block.alt || title }, 'Wedding Guide · bản nháp', title, 8);
          });
        });
      } catch (e) {}
      return out;
    });
    featuredPhotosPromise.then(function (photos) {
      var box = h('div', { id: 'cms-photo-ask', class: 'cms-ui', role: 'dialog', 'aria-modal': 'true' },
        '<div><h3>Chọn ảnh xứng đáng lên trang chủ</h3><p>Chọn một ảnh trong các ảnh được đề xuất từ Gallery và Wedding Guide. Ảnh sẽ thay ngay ảnh đang chọn.</p><div id="cms-photo-grid">' +
        photos.map(function (p, i) { return '<button type="button" data-photo="' + i + '"><img src="' + escAttr(p.src) + '" alt="' + escAttr(p.alt) + '"><b>' + escText(p.alt) + '</b><small>' + p.source + ' · đề xuất ' + p.score + '/10</small></button>'; }).join('') +
        '</div><footer style="display:flex;justify-content:flex-end;margin-top:18px"><button type="button" data-close>Đóng</button></footer></div>');
      document.body.appendChild(box);
      box.querySelector('[data-close]').onclick = function () { box.remove(); };
      box.onclick = function (e) {
        e.stopPropagation();
        var b = e.target.closest('[data-photo]'); if (!b) { if (e.target === box) box.remove(); return; }
        var p = photos[+b.getAttribute('data-photo')], k = keyOf(img); if (!needDoc(k.section)) return;
        change([k.section], 'chọn ảnh nổi bật', function (f) { setImage(f, k.path, { url: p.src, alt: p.alt }); });
        img.src = p.src; img.removeAttribute('srcset'); img.alt = p.alt || '';
        img.setAttribute('data-cms-touched', '');
        box.remove(); pinned = null; hideFrame(); toast('Đã thay bằng ảnh đề xuất từ ' + p.source, { ms: 2200 });
      };
    }).catch(function () { toast('Chưa tải được thư viện ảnh đề xuất', { bad: true }); });
  }
  picker.addEventListener('change', function () {
    var fs = [].slice.call(picker.files || []); if (!fs.length || !pickFor) return;
    if (pickMode === 'add') addImages(pickFor, fs); else replaceImage(pickFor, fs[0]);
  });
  pill.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
  pill.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !shown || shown.kind !== 'img') return;
    e.preventDefault(); e.stopPropagation();
    var img = shown.el, op = b.getAttribute('data-op');
    if (op === 'replace') openPicker(img, 'replace');
    else if (op === 'add') openPicker(img, 'add');
    else if (op === 'del') removeImage(img);
    else moveImage(img, op === 'prev' ? -1 : 1);
  });

  /* ═════════ kéo ảnh từ máy thả vào ═════════ */
  function hasFiles(e) { return e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], 'Files') > -1; }
  var dropTip = 0;
  addEventListener('dragover', function (e) {
    if (!hasFiles(e)) return;
    e.preventDefault();
    var tg = targetAt(e.clientX, e.clientY);
    tg = tg && tg !== 'keep' && tg.kind === 'img' ? tg : null;
    e.dataTransfer.dropEffect = tg ? 'copy' : 'none';
    if (tg) {
      var n = e.dataTransfer.items ? e.dataTransfer.items.length : 1, lst = listOf(keyOf(tg.el));
      setHint(n > 1 && lst ? '⤓ Thả để thêm ' + n + ' ảnh vào đây' : n > 1 ? '⤓ Thả để thay (lấy ảnh đầu tiên)' : '⤓ Thả để thay ảnh này');
      showFrame(tg, 'drop');
    } else {
      hideFrame();
      if (Date.now() - dropTip > 1600) { dropTip = Date.now(); toast('Kéo tới đúng tấm ảnh muốn thay rồi thả ra', { ms: 1500 }); }
    }
  });
  addEventListener('dragleave', function (e) { if (!e.relatedTarget) hideFrame(); });
  addEventListener('drop', function (e) {
    if (!hasFiles(e)) return;
    e.preventDefault(); hideFrame();
    var tg = targetAt(e.clientX, e.clientY), fs = [].slice.call(e.dataTransfer.files || []);
    if (!tg || tg === 'keep' || tg.kind !== 'img') return toast('Hãy thả ảnh lên đúng một tấm ảnh trên trang', { bad: true });
    if (fs.length > 1 && listOf(keyOf(tg.el))) addImages(tg.el, fs);
    else replaceImage(tg.el, fs[0]);
  });
  document.addEventListener('dragstart', function (e) { if (e.target && e.target.closest && !isUI(e.target)) e.preventDefault(); });

  /* ═════════ nén ảnh ngay trên máy ═════════ */
  function mb(n) { return n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function slugify(name) {
    var s = String(name || '').replace(/\.[a-z0-9]+$/i, '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
    if (s.length < 3) s = 'anh';
    return s + '-' + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 5);
  }
  function altFrom(name) {
    var t = String(name || '').replace(/\.[a-z0-9]+$/i, '').replace(/[_\-]+/g, ' ').replace(/\s+/g, ' ').trim();
    var words = t.split(' ').filter(function (w) { return /\p{L}{2,}/u.test(w) && !/^(img|dsc|dscf|mg|edit|final|copy|evoto|export|xuat|xuất)$/i.test(w.replace(/\d+/g, '')); });
    if (words.length < 2) return 'Ảnh cưới NOW Studio';
    t = words.join(' ');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function toBlob(c, type, q) { return new Promise(function (r) { c.toBlob(r, type, q); }); }
  function decodeImg(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { res(im); }; im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('decode')); };
      im.src = u;
    });
  }
  function decode(file) {
    if (window.createImageBitmap) return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return decodeImg(file); });
    return decodeImg(file);
  }
  function compress(file, widths) {
    return decode(file).then(function (src) {
      var w0 = src.width || src.naturalWidth, h0 = src.height || src.naturalHeight, out = { blobs: {} }, ext = null, chain = Promise.resolve();
      widths.forEach(function (W) {
        chain = chain.then(function () {
          var w = Math.min(W, w0), hh = Math.round(h0 * w / w0);
          var c = document.createElement('canvas'); c.width = w; c.height = hh;
          var ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(src, 0, 0, w, hh);
          return (ext === 'jpg' ? Promise.resolve(null) : toBlob(c, 'image/webp', W >= 1400 ? 0.8 : 0.82)).then(function (b) {
            if (b && b.type === 'image/webp') { ext = 'webp'; return b; }
            ext = 'jpg'; return toBlob(c, 'image/jpeg', 0.84);
          }).then(function (b) { out.blobs[W] = b; if (W === widths[0]) { out.w = w; out.h = hh; } c.width = c.height = 0; });
        });
      });
      return chain.then(function () { if (src.close) src.close(); out.ext = ext; out.w0 = w0; out.h0 = h0; return out; });
    });
  }
  /* trả về { url (blob để xem), w, h, alt, … } và ghi file cần đăng vào assets */
  function prepare(file, section) {
    if (!file || (!/^image\//.test(file.type) && !/\.(heic|heif|tiff?)$/i.test(file.name))) return Promise.reject(new Error('Đây không phải file ảnh'));
    if (file.size > 80 * 1048576) return Promise.reject(new Error('Ảnh lớn hơn 80 MB, hãy xuất lại nhỏ hơn'));
    var feed = section === 'proofs';
    return compress(file, feed ? FEED_W : PHOTO_W).then(function (r) {
      var slug = slugify(file.name), out = { w: r.w, h: r.h, alt: altFrom(file.name), w0: r.w0, before: file.size };
      if (feed) {
        var full = URL.createObjectURL(r.blobs[1600]), th = URL.createObjectURL(r.blobs[640]);
        assets[full] = { final: 'media/feedback/' + slug + '.' + r.ext, files: [{ path: 'media/feedback/' + slug + '.' + r.ext, blob: r.blobs[1600] }] };
        assets[th] = { final: 'media/feedback/' + slug + '-640.' + r.ext, files: [{ path: 'media/feedback/' + slug + '-640.' + r.ext, blob: r.blobs[640] }] };
        out.url = full; out.thumb = th; out.after = r.blobs[1600].size;
      } else {
        var base = 'media/photos/' + slug, u = URL.createObjectURL(r.blobs[1400]);
        assets[u] = { final: '/' + base + '.' + r.ext, files: PHOTO_W.map(function (W) { return { path: base + (W === 2000 ? '' : '-' + W) + '.' + r.ext, blob: r.blobs[W] }; }) };
        out.url = u; out.after = r.blobs[1400].size;
      }
      return out;
    }, function () {
      throw new Error(/\.(heic|heif)$/i.test(file.name)
        ? 'Ảnh HEIC (iPhone) chưa đọc được trên trình duyệt này. Hãy xuất JPG từ Capture One/Photoshop, hoặc mở chế độ sửa bằng Safari.'
        : 'Không đọc được ảnh này. Hãy xuất lại dạng JPG hoặc PNG.');
    });
  }

  /* ═════════ hiệu ứng ═════════ */
  function busyOn(img, text) {
    var b = h('div', { class: 'cms-busy cms-ui' }, '<span>' + text + '</span>');
    document.body.appendChild(b);
    var go = true;
    (function loop() { if (!go) return; var r = visibleRect(img) || { left: -999, top: 0, width: 0, height: 0 }; Object.assign(b.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); requestAnimationFrame(loop); })();
    img._cmsBusy = true;
    return function () { go = false; img._cmsBusy = false; if (RM) return b.remove(); b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220 }).onfinish = function () { b.remove(); }; };
  }
  function imgFor(key) {   // ảnh đang hiển thị cho khoá này (ưu tiên lá feedback đang thấy)
    var all = [].slice.call(document.querySelectorAll('img[data-cms-img="' + key + '"]'));
    return all.filter(function (i) { var r = i.getBoundingClientRect(); return r.width > 4 && r.bottom > 0 && r.top < innerHeight; })[0] || all[0] || null;
  }
  function develop(img, note) {
    if (!img) return;
    var go = function () {
      var r = visibleRect(img);
      if (!RM) {
        var end = getComputedStyle(img).filter; end = end === 'none' ? 'blur(0px) saturate(1) brightness(1)' : end;
        img.animate([{ filter: 'blur(18px) saturate(0) brightness(1.4)', opacity: 0.35 }, { filter: end, opacity: 1 }], { duration: 1000, easing: 'cubic-bezier(.2,.7,.2,1)' });
        if (r) {
          var s = h('div', { class: 'cms-shine' }, '<i></i>');
          Object.assign(s.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
          document.body.appendChild(s);
          s.firstChild.animate([{ transform: 'translateX(-70%)' }, { transform: 'translateX(70%)' }], { duration: 1100, easing: 'cubic-bezier(.4,0,.2,1)', delay: 150 }).onfinish = function () { s.remove(); };
        }
      }
      if (note && r) {
        var f = h('div', { class: 'cms-float cms-ui' }, note);
        document.body.appendChild(f);
        Object.assign(f.style, { left: (r.left + r.width / 2) + 'px', top: (r.top + r.height / 2) + 'px' });
        f.animate([{ transform: 'translate(-50%,-30%) scale(.85)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .18 },
          { transform: 'translate(-50%,-60%)', opacity: 1, offset: .75 }, { transform: 'translate(-50%,-95%)', opacity: 0 }], { duration: RM ? 2200 : 2400, easing: 'ease-out' }).onfinish = function () { f.remove(); };
      }
    };
    if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
  }
  function boxOf(img) { return img.closest('.e-unit, .fv-card, .g-fig, figure') || img; }
  function snapRects(section) {
    var m = {};
    document.querySelectorAll('img[data-cms-img^="' + section + '|"]').forEach(function (i) { m[i.getAttribute('src')] = boxOf(i).getBoundingClientRect(); });
    return m;
  }
  function flip(section, before) {
    if (RM) return;
    requestAnimationFrame(function () {
      document.querySelectorAll('img[data-cms-img^="' + section + '|"]').forEach(function (i) {
        var r0 = before[i.getAttribute('src')], b = boxOf(i);
        if (!r0 || getComputedStyle(b).transform !== 'none' || getComputedStyle(b).position === 'absolute') return;
        var r1 = b.getBoundingClientRect(), dx = r0.left - r1.left, dy = r0.top - r1.top;
        if (Math.abs(dx) + Math.abs(dy) < 2) return;
        b.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 520, easing: EASE });
      });
    });
  }
  function sparkle(el) {
    if (RM) return;
    var r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (var i = 0; i < 16; i++) {
      var d = h('i', { class: 'cms-spark' }), a = (i / 16) * Math.PI * 2, dist = 46 + Math.random() * 40;
      d.style.left = cx + 'px'; d.style.top = cy + 'px'; document.body.appendChild(d);
      d.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(a) * dist + 'px), calc(-50% + ' + Math.sin(a) * dist + 'px)) scale(.2)', opacity: 0 }],
        { duration: 700 + Math.random() * 300, easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = (function (x) { return function () { x.remove(); }; })(d);
    }
  }
  function refocus(key, mode) {   // sau khi vẽ lại: khung ngắm bám theo ảnh vừa thao tác
    setTimeout(function () {
      var img = imgFor(key); if (!img) return hideFrame();
      var tg = { kind: 'img', el: img };
      if (pinned) pinned = tg;
      showFrame(tg, mode);
    }, 140);
  }

  /* ═════════ thao tác ảnh ═════════ */
  function needDoc(section) { if (docs[section]) return true; toast('Phần này chưa sửa trực tiếp được, hãy dùng trang quản lý cũ trong menu ⋯', { bad: true }); return false; }
  function setImage(fields, path, p) {
    if (path === 'heroCover') {
      var heroSlides = fields.slides || (fields.slides = []);
      if (heroSlides[0]) { heroSlides[0].url = p.url; heroSlides[0].alt = p.alt || ''; }
      return;
    }
    var cur = getPath(fields, path);
    if (cur && typeof cur === 'object') {
      if ('src' in cur) cur.src = p.url;
      else if ('image' in cur && !('url' in cur)) cur.image = p.url;
      else cur.url = p.url;
      delete cur.srcset;
      if ('thumb' in cur || p.thumb) cur.thumb = p.thumb || '';
      if ('w' in cur || p.thumb) { cur.w = p.w; cur.h = p.h; }
      if ('width' in cur) { cur.width = p.w; cur.height = p.h; }
      if ('alt' in cur || !('w' in cur)) cur.alt = p.alt;
      if ('updatedAt' in cur) cur.updatedAt = new Date().toISOString();
    } else setPath(fields, path, p.url);
  }
  function replaceImage(img, file) {
    var k = keyOf(img); if (!needDoc(k.section)) return;
    var key = img.getAttribute('data-cms-img'), done = busyOn(img, 'Đang nén ' + mb(file.size) + '…');
    ready.then(function () { return prepare(file, k.section); }).then(function (p) {
      done();
      document.querySelectorAll('img[data-cms-img="' + key + '"]').forEach(function (i) { i.setAttribute('data-cms-touched', ''); });
      change([k.section], 'thay ảnh', function (f) { setImage(f, k.path, p); });
      setTimeout(function () { develop(imgFor(key) || img, mb(p.before) + ' → <b>' + mb(p.after) + '</b> ✓'); }, k.section === 'proofs' ? 160 : 30);
      if (p.w0 < 1400 && k.section !== 'proofs') toast('Ảnh gốc hơi nhỏ (' + p.w0 + ' px), trên màn lớn có thể chưa thật nét.', { ms: 5200 });
      refocus(key);
    }).catch(function (e) { done(); toast(e.message, { bad: true, ms: 7000 }); });
  }
  function nearRatio(w, hh) {
    var a = w / hh, best = RATIOS[0], d = 9;
    RATIOS.forEach(function (r) { var p = r.split('/'), x = Math.abs(Math.log(p[0] / p[1] / a)); if (x < d) { d = x; best = r; } });
    return best;
  }
  function newItem(section, arrName, ref, p) {
    var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5), now = new Date().toISOString();
    if (section === 'proofs') return { _id: 'fb-' + id, src: p.url, thumb: p.thumb, w: p.w, h: p.h, title: '', note: '', category: (ref && ref.category) || '', source: 'other', status: 'published', consent: true, createdAt: now, updatedAt: now };
    if (arrName === 'editorial.images') return { _id: 'ed-' + id, src: p.url, alt: p.alt, column: (ref && ref.column) || 'left', order: ((ref && +ref.order) || 0) + 0.5, size: 'medium', type: p.w > p.h ? 'landscape' : 'portrait', ratio: nearRatio(p.w, p.h) };
    return { _id: 'fw-' + id, src: p.url, alt: p.alt, category: '', couple: '', year: '' };
  }
  function renumber(arr) {   // Câu chuyện: thứ tự trong từng cột 1, 2, 3…
    ['left', 'center', 'right'].forEach(function (c) {
      arr.filter(function (x) { return (x.column || 'left') === c; }).sort(function (a, b) { return (+a.order || 0) - (+b.order || 0); })
        .forEach(function (x, i) { x.order = i + 1; });
    });
  }
  var consentOK = false;
  function addImages(img, files) {
    var k = keyOf(img), L = listOf(k); if (!L || !needDoc(k.section)) return;
    files = files.filter(function (f) { return f && (/^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name)); });
    if (!files.length) return toast('Không có file ảnh nào', { bad: true });
    var gate = k.section === 'proofs' && !consentOK
      ? ask('Đăng feedback của khách?', 'Ảnh feedback sẽ hiện công khai trên website. Anh xác nhận khách đã đồng ý cho NOW đăng và thông tin cá nhân đã được che nhé.', 'Khách đã đồng ý', 'Chưa')
      : Promise.resolve(true);
    gate.then(function (ok) {
      if (!ok) return;
      if (k.section === 'proofs') consentOK = true;
      var done = busyOn(img, 'Đang nén ' + files.length + ' ảnh…');
      var list = [], chain = ready;
      files.forEach(function (f) { chain = chain.then(function () { return prepare(f, k.section).then(function (p) { list.push(p); }); }); });
      chain.then(function () {
        done();
        var before = snapRects(k.section), keys = [];
        change([k.section], 'thêm ' + list.length + ' ảnh', function (fd) {
          var arr = getPath(fd, L.arr), ref = arr[L.i];
          list.forEach(function (p, j) { arr.splice(L.i + 1 + j, 0, newItem(k.section, L.arr, ref, p)); keys.push(k.section + '|' + L.arr + '.' + (L.i + 1 + j)); });
          if (L.arr === 'editorial.images') renumber(arr);
        });
        flip(k.section, before);
        setTimeout(function () { keys.forEach(function (kk, j) { setTimeout(function () { develop(imgFor(kk), j ? null : '+' + list.length + ' ảnh ✓'); }, j * 120); }); }, 180);
        refocus(keys[0]);
      }).catch(function (e) { done(); toast(e.message, { bad: true, ms: 7000 }); });
    });
  }
  function removeImage(img) {
    var k = keyOf(img), L = listOf(k); if (!L || !needDoc(k.section)) return;
    var arr = getPath(fieldsOf(docs[k.section].raw), L.arr);
    if (arr.length <= 1) return toast('Đây là ảnh cuối cùng của phần này, hãy thay ảnh thay vì xoá', { bad: true });
    pinned = null; hideFrame();
    var box = boxOf(img), go = function () {
      var before = snapRects(k.section);
      change([k.section], 'xoá ảnh', function (fd) { getPath(fd, L.arr).splice(L.i, 1); });
      flip(k.section, before);
      toast('Đã xoá ảnh', { action: { label: 'Hoàn tác', fn: undo }, ms: 5000 });
    };
    if (RM) return go();
    var t0 = getComputedStyle(box).transform; t0 = t0 === 'none' ? '' : t0 + ' ';
    box.animate([{ transform: t0 + 'scale(1)', opacity: 1, filter: 'blur(0)' }, { transform: t0 + 'scale(.86)', opacity: 0, filter: 'blur(8px)' }],
      { duration: 320, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).onfinish = go;
  }
  function visualOrder(section, arrName, arr) {
    var idx = arr.map(function (x, i) { return i; });
    if (section === 'proofs') idx = idx.filter(function (i) { var x = arr[i]; return x && x.status === 'published' && x.consent === true; });
    if (arrName === 'editorial.images') {
      var C = { left: 0, center: 1, right: 2 };
      idx.sort(function (a, b) { var x = arr[a], y = arr[b]; return (C[x.column || 'left'] - C[y.column || 'left']) || ((+x.order || 0) - (+y.order || 0)); });
    }
    return idx;
  }
  function swapItems(arrName, arr, i, j) {
    if (arrName === 'editorial.images') {     // đổi vị trí (cột + thứ tự), mỗi ảnh giữ tỷ lệ của mình
      var a = arr[i], b = arr[j], c = a.column, o = a.order;
      a.column = b.column; a.order = b.order; b.column = c; b.order = o;
    } else { var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
  }
  function moveImage(img, dir) {
    var k = keyOf(img), L = listOf(k); if (!L || !needDoc(k.section)) return;
    var arr = getPath(fieldsOf(docs[k.section].raw), L.arr), ord = visualOrder(k.section, L.arr, arr), pos = ord.indexOf(L.i), j = ord[pos + dir];
    if (j == null) return toast(dir < 0 ? 'Ảnh này đã ở đầu danh sách' : 'Ảnh này đã ở cuối danh sách', { ms: 1800 });
    var before = snapRects(k.section);
    change([k.section], 'đổi chỗ ảnh', function (fd) { swapItems(L.arr, getPath(fd, L.arr), L.i, j); });
    flip(k.section, before);
    refocus(k.section + '|' + L.arr + '.' + (L.arr === 'editorial.images' ? L.i : j));
  }
  function dropOnto(img, target) {
    var k = keyOf(img), L = listOf(k), T = listOf(keyOf(target));
    if (!L || !T || T.section !== L.section || T.arr !== L.arr || T.i === L.i) return;
    var before = snapRects(k.section);
    change([k.section], 'đổi chỗ ảnh', function (fd) {
      var arr = getPath(fd, L.arr);
      if (L.arr === 'editorial.images') swapItems(L.arr, arr, L.i, T.i);
      else arr.splice(T.i, 0, arr.splice(L.i, 1)[0]);
    });
    flip(k.section, before);
    refocus(k.section + '|' + L.arr + '.' + (L.arr === 'editorial.images' ? L.i : T.i));
  }

  /* ── kéo ảnh trong trang để đổi chỗ ── */
  var dragging = null, down = null;
  addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0 || editing || isUI(e.target)) return;
    var tg = targetAt(e.clientX, e.clientY);
    if (!tg || tg === 'keep' || tg.kind !== 'img' || !listOf(keyOf(tg.el))) return;
    down = { x: e.clientX, y: e.clientY, img: tg.el };
  }, true);
  addEventListener('pointermove', function (e) {
    if (!down) return;
    if (!dragging) {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8) return;
      var g = h('div', { id: 'cms-ghost', class: 'cms-ui' }), r = down.img.getBoundingClientRect();
      g.style.backgroundImage = 'url("' + (down.img.currentSrc || down.img.src) + '")';
      g.style.height = Math.round(150 * Math.min(1.6, Math.max(.6, r.height / r.width))) + 'px';
      document.body.appendChild(g);
      dragging = { img: down.img, ghost: g, x: e.clientX, y: e.clientY, gx: e.clientX, gy: e.clientY, over: null };
      boxOf(down.img).classList.add('cms-lifted'); document.body.classList.add('cms-dragging');
      hideFrame();
      (function loop() {
        if (!dragging) return;
        dragging.gx += (dragging.x - dragging.gx) * (RM ? 1 : .28); dragging.gy += (dragging.y - dragging.gy) * (RM ? 1 : .28);
        var tilt = Math.max(-8, Math.min(8, (dragging.x - dragging.gx) * .2)) - 3;
        dragging.ghost.style.left = dragging.gx + 'px'; dragging.ghost.style.top = dragging.gy + 'px';
        dragging.ghost.style.transform = 'translate(-50%,-50%) rotate(' + tilt.toFixed(1) + 'deg)';
        requestAnimationFrame(loop);
      })();
    }
    dragging.x = e.clientX; dragging.y = e.clientY;
    var tg = targetAt(e.clientX, e.clientY), L = listOf(keyOf(dragging.img)), T = tg && tg !== 'keep' && tg.kind === 'img' ? listOf(keyOf(tg.el)) : null;
    var ok = T && L && T.section === L.section && T.arr === L.arr && T.i !== L.i;
    dragging.over = ok ? tg.el : null;
    if (ok) { setHint('Đặt vào chỗ này'); showFrame(tg, 'swap'); }
    else frame.classList.remove('on');
  }, true);
  addEventListener('pointerup', function () {
    if (dragging) {
      var d = dragging; dragging = null; swallowClick = true; setTimeout(function () { swallowClick = false; }, 0);
      boxOf(d.img).classList.remove('cms-lifted'); document.body.classList.remove('cms-dragging');
      d.ghost.remove(); frame.classList.remove('swap');
      if (d.over) dropOnto(d.img, d.over); else hideFrame();
    }
    down = null;
  }, true);

  /* ═════════ sửa chữ ═════════ */
  var editing = null;
  function escT(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/ /g, '&nbsp;'); }
  function markAtoms(root) {
    [].forEach.call(root.children, function (c) {
      if (INLINE[c.tagName]) markAtoms(c);
      else { c.__atom = true; c.setAttribute('contenteditable', 'false'); }
    });
  }
  function serHTML(node, n) {             // chữ tĩnh → html (thẻ nghiêng/đậm/span giữ nguyên, phần không phải chữ = ⟦k⟧)
    n = n || { k: 0 };
    var out = '';
    [].forEach.call(node.childNodes, function (c) {
      if (c.nodeType === 3) { out += escT(c.nodeValue); return; }
      if (c.nodeType !== 1) return;
      if (c.__atom || (!INLINE[c.tagName] && n.all)) { out += '⟦' + (n.k++) + '⟧'; return; }
      if (c.tagName === 'BR') { out += '<br>'; return; }
      if (INLINE[c.tagName]) {
        var t = c.tagName.toLowerCase(), a = '';
        ['class', 'aria-hidden', 'lang'].forEach(function (k) {
          var v = c.getAttribute(k); if (k === 'class' && v) v = v.replace(/(^|\s)on(?=\s|$)/g, ' ').trim();   // .on do hiệu ứng nét tô, không lưu
          if (v && /^[\w\s-]*$/.test(v)) a += ' ' + k + '="' + v + '"';
        });
        out += '<' + t + a + '>' + serHTML(c, n) + '</' + t + '>'; return;
      }
      out += (out && !/<br>$/.test(out) ? '<br>' : '') + serHTML(c, n);   // div/p do trình duyệt tự chèn
    });
    return out;
  }
  function serMD(node) {                  // chữ trong JSON → *nghiêng*, xuống dòng = \n
    var out = '';
    [].forEach.call(node.childNodes, function (c) {
      if (c.nodeType === 3) out += c.nodeValue;
      else if (c.nodeName === 'BR') out += '\n';
      else if (/^(EM|I)$/.test(c.nodeName)) { var t = serMD(c); out += t.trim() ? '*' + t + '*' : t; }
      else if (c.nodeName === 'MARK') { var m = serMD(c), lead = m.match(/^\s*/)[0], tail = m.match(/\s*$/)[0]; out += m.trim() ? lead + '==' + m.trim() + '==' + (tail === m ? '' : tail) : m; }
      else if (/^(DIV|P)$/.test(c.nodeName)) out += (out && !/\n$/.test(out) ? '\n' : '') + serMD(c);
      else if (c.nodeType === 1 && !/^svg$/i.test(c.nodeName)) out += serMD(c);
    });
    return out.replace(/ /g, ' ');
  }
  function valueOf(el, fmt) {
    if (fmt === 'html') return serHTML(el, { k: 0 });
    if (fmt === 'paragraphs') {
      var ps = el.querySelectorAll('p');
      var list = ps.length ? [].map.call(ps, function (p) { return serMD(p); }) : serMD(el).split(/\n{2,}/);
      return list.map(function (s) { return s.replace(/\*\*/g, '').trim(); }).filter(Boolean);
    }
    var s = serMD(el).replace(/[ \t]+\n/g, '\n').replace(/\*\*/g, '').trim();
    if (fmt === 'plain' || fmt === 'line') s = s.replace(/\*/g, '').replace(/==/g, '');
    if (fmt === 'line') s = s.replace(/\s*\n\s*/g, ' ');
    return fmt === 'lines' ? s.split('\n').map(function (l) { return l.trim(); }).filter(Boolean) : s;
  }
  function caretAt(x, y) {
    var r = document.caretRangeFromPoint ? document.caretRangeFromPoint(x, y) : null;
    if (!r && document.caretPositionFromPoint) { var p = document.caretPositionFromPoint(x, y); if (p) { r = document.createRange(); r.setStart(p.offsetNode, p.offset); } }
    if (r && editing && editing.el.contains(r.startContainer)) { var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  }
  function startText(info, x, y) {
    if (editing && editing.el === info.el) return;
    if (editing) endText();
    ready.then(function () {
      if (info.kind === 'json' && !docs[info.section]) return toast('Chữ này chưa sửa trực tiếp được, hãy dùng trang quản lý cũ trong menu ⋯', { bad: true });
      var el = info.el;
      if (info.kind === 'html') {         // trang đã bị JS đổi khác bản gốc → dùng bản gốc để sửa
        var s = srcEls[info.id];
        if (s && serHTML(el, { k: 0, all: true }) !== serHTML(s, { k: 0, all: true }) && !htmlEdits[info.id]) el.innerHTML = s.innerHTML;
        markAtoms(el);
      }
      editing = { el: el, info: info, prev: el.innerHTML, before: valueOf(el, info.fmt) };
      el.setAttribute('contenteditable', 'true'); el.setAttribute('spellcheck', 'false');
      el.focus({ preventScroll: true });
      if (x != null) caretAt(x, y);
      tbar.querySelectorAll('.it, .hl').forEach(function (b) { b.hidden = !/^(rich|html|lines|paragraphs)$/.test(info.fmt); });
      tbar.querySelector('.tip').textContent = info.fmt === 'paragraphs' ? 'Enter: đoạn mới · Esc: huỷ' : 'Enter: xong · Shift+Enter: xuống dòng · Esc: huỷ';
      tbar.classList.add('on');
      showFrame({ kind: 'text', el: el }, 'editing'); placeTbar();
    });
  }
  function placeTbar() {
    if (!editing) return;
    var r = editing.el.getBoundingClientRect(), w = tbar.offsetWidth, hh = tbar.offsetHeight;
    var x = Math.max(8, Math.min(innerWidth - w - 8, r.left)), y = r.top - hh - 14;
    if (y < 8) y = Math.min(innerHeight - hh - 90, r.bottom + 14);
    tbar.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  }
  function endText(cancel) {
    var ed = editing; if (!ed) return;
    editing = null; tbar.classList.remove('on');
    var el = ed.el, info = ed.info;
    el.removeAttribute('contenteditable');
    el.querySelectorAll('[contenteditable]').forEach(function (c) { c.removeAttribute('contenteditable'); });
    hideFrame();
    if (cancel) { el.innerHTML = ed.prev; return; }
    var v = valueOf(el, info.fmt);
    if (JSON.stringify(v) === JSON.stringify(ed.before)) return;
    var empty = Array.isArray(v) ? !v.length : !String(v).replace(/<[^>]*>|⟦\d+⟧|&nbsp;/g, '').trim();
    if (empty) { el.innerHTML = ed.prev; return toast('Chữ không được để trống, em giữ lại như cũ', { bad: true }); }
    var restore = function () { var e = document.querySelector(info.sel) || el; e.innerHTML = ed.prev; };
    if (info.kind === 'html') {
      var had = Object.prototype.hasOwnProperty.call(htmlEdits, info.id), old = htmlEdits[info.id];
      htmlEdits[info.id] = v;
      history.push({ label: 'sửa chữ', undo: function () { if (had) htmlEdits[info.id] = old; else delete htmlEdits[info.id]; restore(); } });
      refreshBar(true);
    } else {
      change([info.section], 'sửa chữ', function (f) { setPath(f, info.path, v); }, { quiet: true, onUndo: restore });
      if (info.field && window.NOWCMS && NOWCMS.types[info.field.type] && info.field.type !== 'link') NOWCMS.types[info.field.type](el, v, info.field, info.section);
    }
    saved(el);
  }
  function saved(el) {
    if (RM) return;
    var r = el.getBoundingClientRect(), f = h('div', { class: 'cms-float cms-ui' }, '<b>✓</b> Đã ghi');
    document.body.appendChild(f);
    Object.assign(f.style, { left: Math.min(innerWidth - 60, r.right) + 'px', top: Math.max(20, r.top) + 'px' });
    f.animate([{ transform: 'translate(-50%,-20%) scale(.7)', opacity: 0 }, { transform: 'translate(-50%,-70%) scale(1)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-110%)', opacity: 0 }],
      { duration: 1300, easing: 'ease-out' }).onfinish = function () { f.remove(); };
  }
  function toggleEm() {
    var sel = getSelection(); if (!sel.rangeCount || !editing) return;
    var r = sel.getRangeAt(0); if (!editing.el.contains(r.commonAncestorContainer)) return;
    var n = r.commonAncestorContainer, em = null;
    for (; n && n !== editing.el; n = n.parentNode) if (n.nodeName === 'EM' || n.nodeName === 'I') { em = n; break; }
    if (em) { while (em.firstChild) em.parentNode.insertBefore(em.firstChild, em); em.remove(); return; }
    if (r.collapsed) return toast('Bôi đen chữ muốn in nghiêng trước', { ms: 1600 });
    var e = document.createElement('em'); e.appendChild(r.extractContents()); r.insertNode(e);
    sel.removeAllRanges(); var nr = document.createRange(); nr.selectNodeContents(e); sel.addRange(nr);
  }
  function toggleHl() {
    var sel = getSelection(); if (!sel.rangeCount || !editing) return;
    var r = sel.getRangeAt(0); if (!editing.el.contains(r.commonAncestorContainer)) return;
    var n = r.commonAncestorContainer, mk = null;
    for (; n && n !== editing.el; n = n.parentNode) if (n.nodeName === 'MARK') { mk = n; break; }
    if (mk) { while (mk.firstChild) mk.parentNode.insertBefore(mk.firstChild, mk); mk.remove(); return; }
    if (r.collapsed) return toast('Bôi đen ý chính muốn gạch trước, rồi bấm lại nút này', { ms: 2400 });
    var e = document.createElement('mark'); e.className = 'hl on'; e.appendChild(r.extractContents()); r.insertNode(e);
    sel.removeAllRanges(); var nr = document.createRange(); nr.selectNodeContents(e); sel.addRange(nr);
  }
  tbar.addEventListener('mousedown', function (e) { e.preventDefault(); });
  tbar.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var t = b.getAttribute('data-t');
    if (t === 'it') toggleEm(); else if (t === 'hl') toggleHl(); else endText();
  });
  document.addEventListener('keydown', function (e) {
    var mod = e.metaKey || e.ctrlKey, key = e.key.toLowerCase();
    if (mod && key === 's') { e.preventDefault(); publish(); return; }
    if (!editing) {
      if (mod && !e.shiftKey && key === 'z' && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) { e.preventDefault(); undo(); }
      else if (e.key === 'Escape') { pinned = null; hideFrame(); menu.classList.remove('on'); }
      return;
    }
    var fmt = editing.info.fmt;
    if (e.key === 'Escape') { e.preventDefault(); var el = editing.el; endText(true); el.blur(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (fmt === 'paragraphs' && !e.shiftKey) document.execCommand('insertParagraph');
      else if (e.shiftKey && fmt !== 'line') document.execCommand('insertLineBreak');
      else { editing.el.blur(); endText(); }
    } else if (mod && key === 'i') { e.preventDefault(); if (/^(rich|html|lines|paragraphs)$/.test(fmt)) toggleEm(); }
    else if (mod && key === 'h') { e.preventDefault(); if (/^(rich|html|lines|paragraphs)$/.test(fmt)) toggleHl(); }
    else if (mod && /^[bu]$/.test(key)) e.preventDefault();
  }, true);
  document.addEventListener('focusout', function (e) {
    if (editing && e.target === editing.el) setTimeout(function () { if (editing && document.activeElement !== editing.el) endText(); }, 0);
  }, true);
  document.addEventListener('paste', function (e) {
    if (!editing) return;
    e.preventDefault();
    var t = (e.clipboardData || window.clipboardData).getData('text/plain');
    if (editing.info.fmt === 'line') t = t.replace(/\s*\n\s*/g, ' ');
    document.execCommand('insertText', false, t);
  }, true);

  /* ═════════ hoàn tác ═════════ */
  function undo() {
    if (editing) endText(true);
    var c = history.pop(); if (!c) return;
    c.undo(); pinned = null; hideFrame();
    refreshBar(); toast('Đã hoàn tác: ' + c.label, { ms: 1600 });
  }

  /* ═════════ đăng lên website ═════════ */
  function b64(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(String(fr.result).split(',')[1]); }; fr.onerror = rej;
      fr.readAsDataURL(blob);
    });
  }
  function post(body) {
    var send = function () {
      return fetch('/api/publish', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'Máy chủ trả về dữ liệu lạ (mã ' + r.status + ')' }; }).then(function (j) { j._status = r.status; return j; }); });
    };
    return send().then(function (j) { return j._status !== 401 ? j : window.NOWCMSPublish.showLogin().then(send); });
  }
  function publish() {
    if (busy || !history.length) return;
    if (editing) endText();
    var names = Object.keys(docs).filter(function (n) { return JSON.stringify(docs[n].raw) !== docs[n].base; });
    var html = Object.keys(htmlEdits).map(function (id) { return { id: id, html: htmlEdits[id] }; });
    if (!names.length && !html.length) { history = []; refreshBar(); return toast('Không có gì thay đổi so với bản đang chạy'); }
    var text = names.map(function (n) { return JSON.stringify(docs[n].raw); }).join('');
    var need = Object.keys(assets).filter(function (u) { return !assets[u].up && text.indexOf(u) > -1; });
    var batches = [], cur = [], nf = 0;
    need.forEach(function (u) { var n = assets[u].files.length; if (cur.length && (cur.length >= 8 || nf + n > 32)) { batches.push(cur); cur = []; nf = 0; } cur.push(u); nf += n; });
    batches.push(cur);
    busy = true; refreshBar();
    var label = function (t) { btnGo.firstChild.nodeValue = t + ' '; };
    label('Đang chuẩn bị…');
    (window.NOWCMSPublish ? window.NOWCMSPublish.checkAuth() : Promise.resolve(false)).then(function (ok) {
      return ok ? true : window.NOWCMSPublish.showLogin();
    }).then(function () {
      return Promise.all(names.map(function (n) {      // ai đó vừa sửa ở trang quản lý cũ?
        return fetch('/' + docs[n].path + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) { return j && JSON.stringify(j) !== docs[n].base ? n : null; });
      })).then(function (cf) {
        cf = cf.filter(Boolean);
        if (!cf.length) return true;
        return ask('Có thay đổi khác vừa được đăng', 'Phần ' + cf.map(function (n) { return (SCHEMA.sections[n] || {}).title || n; }).join(', ') + ' vừa được sửa ở nơi khác sau khi anh mở trang này. Đăng bản của anh sẽ thay bản đó.', 'Vẫn đăng bản của tôi', 'Để tôi xem lại');
      });
    }).then(function (go) {
      if (!go) throw new Error('đã dừng');
      var step = Promise.resolve(), N = batches.length;
      batches.forEach(function (bt, bi) {
        step = step.then(function () {
          label(N > 1 ? 'Đang đăng ' + (bi + 1) + '/' + N + '…' : 'Đang đăng…');
          var files = [].concat.apply([], bt.map(function (u) { return assets[u].files; }));
          return Promise.all(files.map(function (f) { return b64(f.blob).then(function (d) { return { path: f.path, b64: d }; }); })).then(function (images) {
            var last = bi === N - 1, body = { images: images, files: [], message: 'Chế độ sửa: ' + (bt.length ? bt.length + ' ảnh' : 'nội dung') };
            if (last) {
              body.files = names.map(function (n) {
                var s = JSON.stringify(docs[n].raw);
                Object.keys(assets).forEach(function (u) { if (s.indexOf(u) > -1) s = s.split(u).join(assets[u].final); });
                var j = JSON.parse(s); if ('updatedAt' in j) j.updatedAt = new Date().toISOString();
                return { path: docs[n].path, json: j };
              });
              body.html = html;
              if (html.length) body.message += ', sửa ' + html.length + ' đoạn chữ';
              if (names.length) body.message += ', cập nhật ' + names.map(function (n) { return docs[n].path.replace('content/', ''); }).join(', ');
            }
            return post(body).then(function (j) {
              if (!j.ok) throw new Error(j.error || 'Đăng chưa được');
              bt.forEach(function (u) { assets[u].up = true; shownAs[assets[u].final] = u; });
              if (last) body.files.forEach(function (f, i) { var n = names[i]; docs[n].raw = f.json; docs[n].base = JSON.stringify(f.json); });
            });
          });
        });
      });
      return step;
    }).then(function () {
      Object.keys(htmlEdits).forEach(function (id) { var e = document.querySelector('[data-ed="' + id + '"]'); if (e) srcEls[id] = e.cloneNode(true); });
      htmlEdits = {}; history = [];
      sparkle(btnGo);
      toast('<b>Đã đăng!</b> Website sẽ hiện bản mới sau khoảng 1–2 phút.', { ms: 6000 });
    }).catch(function (e) {
      if (String(e && e.message) === 'đã dừng') return toast('Chưa đăng. Thay đổi của anh vẫn còn đây.');
      toast('Chưa đăng được: ' + String(e && e.message || e).replace(/</g, '&lt;') + '. Thay đổi vẫn còn đây, anh bấm Đăng lại nhé.', { bad: true, ms: 9000 });
    }).then(function () {
      busy = false; label('Đăng lên website'); refreshBar();
    });
  }

  /* ═════════ thanh công cụ ═════════ */
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var act = b.getAttribute('data-act');
    if (act === 'publish') publish();
    else if (act === 'undo') undo();
    else if (act === 'menu') menu.classList.toggle('on');
  });
  menu.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var act = b.getAttribute('data-act'); menu.classList.remove('on');
    if (act === 'discard') {
      (history.length ? ask('Bỏ hết thay đổi?', 'Bỏ ' + history.length + ' thay đổi chưa đăng và tải lại trang như bản đang chạy.', 'Bỏ hết') : Promise.resolve(true))
        .then(function (ok) { if (ok) { history = []; location.reload(); } });
    } else if (act === 'help') coach(true);
    else if (act === 'exit') {
      (history.length ? ask('Thoát chế độ sửa?', 'Còn ' + history.length + ' thay đổi chưa đăng sẽ bị bỏ.', 'Vẫn thoát') : Promise.resolve(true))
        .then(function (ok) { if (ok) { history = []; location.href = '/'; } });
    }
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('#cms-menu, [data-act="menu"]')) menu.classList.remove('on'); });
  addEventListener('beforeunload', function (e) { if (history.length) { e.preventDefault(); e.returnValue = ''; } });

  if (!window.NOWCMSPublish) { var s = document.createElement('script'); s.src = '/js/nowcms.publish-api.js'; document.head.appendChild(s); }
  refreshBar(); coach();
  window.NOWEditor = { docs: docs, publish: publish, undo: undo, compress: compress, state: function () { return { history: history.length, html: htmlEdits, dirty: Object.keys(docs).filter(function (n) { return JSON.stringify(docs[n].raw) !== docs[n].base; }) }; } };
})();
