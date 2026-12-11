/* NOW·STUDIO · nhắc "chỉ cần cuộn" đi theo khách trên mọi trang.
   Nằm giữa-dưới màn hình (chỗ mắt dễ thấy nhất, không đè nút Zalo bên phải), không chặn bấm chuột.
   Tự ẩn khi: khách đang gõ vào ô nhập, hoặc đã cuộn tới cuối trang. */
(function () {
  'use strict';
  if (document.getElementById('scroll-hint')) return;
  var touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
  var css = '#scroll-hint{position:fixed;left:50%;bottom:max(16px,env(safe-area-inset-bottom));z-index:60;translate:-50% 0;display:inline-flex;align-items:center;gap:10px;padding:8px 16px 8px 11px;border-radius:999px;' +
    'background:rgb(14 15 16/.62);border:1px solid rgb(255 255 255/.22);-webkit-backdrop-filter:blur(12px) saturate(1.2);backdrop-filter:blur(12px) saturate(1.2);box-shadow:0 10px 30px -12px rgb(0 0 0/.55);' +
    'color:rgb(255 255 255/.94);font:500 12.5px/1.3 var(--sc-font-text,system-ui,sans-serif);letter-spacing:.01em;white-space:nowrap;pointer-events:none;' +
    'opacity:0;transform:translateY(10px);transition:opacity .5s ease,transform .5s ease}' +
    '#scroll-hint.on{opacity:1;transform:none}#scroll-hint b{font-weight:600;color:#fff}' +
    '#scroll-hint .sh-ic{position:relative;flex:none;width:16px;height:24px;border:1.5px solid #fff;border-radius:9px}' +
    '#scroll-hint .sh-ic i{position:absolute;left:50%;top:5px;width:2.5px;height:6px;margin-left:-1.25px;border-radius:2px;background:#fff;animation:shWheel 1.7s cubic-bezier(.4,0,.2,1) infinite}' +
    '@keyframes shWheel{0%{transform:translateY(0);opacity:0}25%{opacity:1}80%{transform:translateY(7px);opacity:0}100%{opacity:0}}' +
    '#scroll-hint.touch .sh-ic{width:20px;height:20px;border:0}' +
    '#scroll-hint.touch .sh-ic i{top:auto;bottom:2px;width:9px;height:9px;margin-left:-4.5px;border-radius:0;background:none;border:solid #fff;border-width:2px 2px 0 0;transform:rotate(-45deg);animation:shSwipe 1.6s cubic-bezier(.4,0,.2,1) infinite}' +
    '@keyframes shSwipe{0%{transform:translateY(5px) rotate(-45deg);opacity:0}30%{opacity:1}100%{transform:translateY(-6px) rotate(-45deg);opacity:0}}' +
    '@media (max-width:520px){#scroll-hint{left:14px;translate:none;bottom:max(14px,env(safe-area-inset-bottom));white-space:normal;max-width:calc(100vw - 150px);border-radius:20px;font-size:12px;padding:7px 14px 7px 10px}}' +
    '@media (prefers-reduced-motion:reduce){#scroll-hint,#scroll-hint .sh-ic i{transition:none;animation:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var el = document.createElement('div');
  el.id = 'scroll-hint'; el.className = touch ? 'touch' : ''; el.setAttribute('role', 'note');
  el.innerHTML = '<span class="sh-ic" aria-hidden="true"><i></i></span><span><b>' + (touch ? 'Chỉ cần vuốt lên' : 'Chỉ cần cuộn chuột') + '</b> để xem hết trang. Không cần bấm gì cả.</span>';
  document.body.appendChild(el);
  var typing = false;
  function upd() {
    var de = document.documentElement, atEnd = scrollY + innerHeight > de.scrollHeight - 140;
    el.classList.toggle('on', !typing && !atEnd);
  }
  addEventListener('focusin', function (e) { typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName); upd(); });
  addEventListener('focusout', function () { typing = false; upd(); });
  addEventListener('scroll', upd, { passive: true });
  addEventListener('resize', upd, { passive: true });
  setTimeout(upd, 900);
})();
