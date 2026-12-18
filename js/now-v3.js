/* NOW·STUDIO · trang chủ bản v3: mỗi đoạn cuộn là một kiểu trải nghiệm khác nhau.
   1 Mở màn     ảnh 3 lớp, chữ NOW trồi lên sau lưng cặp đôi, nền chuyển nét, khung thu thành thẻ
   2 Feedback   tin nhắn "đáp xuống" đúng chỗ khi cuộn tới
   3 Lời ngỏ    ảnh lớn đứng yên tự đổi; chữ sáng lên từng từ theo nhịp đọc
   4 Khoảnh khắc từng tấm ảnh in được đặt xuống bàn (giữ khung gốc, không cắt mặt)
   5 Câu chuyện khung ngắm: mỗi nấc cuộn một lần bấm máy, khung đổi hình theo tỉ lệ ảnh, dải phim chạy theo
   6 Trọn gói   Đóm (linh vật) trao từng dịch vụ, mỗi dịch vụ bay ra từ chiếc đèn của Đóm
   7 Cẩm nang   mục lục tạp chí: ảnh bài kế kéo màn từ dưới lên, tựa bài đang đọc sáng lên
   8 Zalo       tin nhắn hiện lần lượt như đang chat
   Chỉ dùng transform/opacity; mỗi phần chỉ tính toán khi đang ở trên màn hình.
   Giữ các hàm CMS gọi: goSlide, initHeroSlider, toggleMenu. Bộ máy cuộn: js/scrollcraft.js (không sửa). */
(function () {
  'use strict';

  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function inout(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function readP(el) { return parseFloat(el.style.getPropertyValue('--sc-p')) || 0; }
  function isMobile() { return innerWidth <= 860; }

  /* chạy một hàm vẽ mỗi khung hình, nhưng chỉ khi phần đó đang hiện trên màn hình */
  function whileVisible(el, paint, margin) {
    if (!el) return;
    var live = false, raf = 0;
    function loop() { paint(); raf = live ? requestAnimationFrame(loop) : 0; }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        live = en[0].isIntersecting;
        if (live && !raf) raf = requestAnimationFrame(loop);
      }, { rootMargin: margin || '10% 0px' }).observe(el);
    } else { live = true; loop(); }
    paint();
  }

  function cloudSized(url, w) {
    if (!url || url.indexOf('res.cloudinary.com') < 0 || url.indexOf('/upload/') < 0) return url;
    var N = window.NOWNET; if (N && w > 500) w = N.cap(w);   /* điện thoại / mạng yếu: xin ảnh vừa đủ màn hình */
    var q = N ? N.q : 'q_auto';
    if (/\/upload\/w_\d+/.test(url)) return url.replace(/\/upload\/w_\d+[^/]*\//, '/upload/w_' + w + ',' + q + ',f_auto/');
    return url.replace('/upload/', '/upload/w_' + w + ',' + q + ',f_auto/');
  }

  /* ═════════ 1. Mở màn ═════════ */
  var hero = $('#hero');
  if (hero) {
    /* tiêu đề từ CMS xuống dòng bằng <br>: thêm khoảng trắng sau mỗi <br> để khi màn hình hẹp gộp thành một dòng vẫn đúng chữ */
    [$('.hx-title', hero), $('#services .section-title'), $('#blog .gd-head h2')].forEach(function (el) {
      if (!el) return;
      var spaceBr = function () {
        $$('br', el).forEach(function (br) {
          var n = br.nextSibling;
          if (!n || n.nodeType !== 3 || !/^\s/.test(n.nodeValue)) br.parentNode.insertBefore(document.createTextNode(' '), br.nextSibling);
        });
      };
      spaceBr(); new MutationObserver(spaceBr).observe(el, { childList: true });
    });
    /* Nhịp cuộn mượt: con lăn chuột nhảy từng nấc ~100px, nên không vẽ thẳng theo vị trí cuộn mà cho
       một "kim chỉ" đuổi theo nó (giảm dần theo thời gian thật, nên 60Hz hay 120Hz đều mượt như nhau).
       Chỉ ghi biến khi giá trị đổi; mọi chuyển động trong hero chỉ dùng transform/opacity để máy vẽ bằng GPU. */
    var hSm = -1, hT = 0, hLastW = '';
    var hRate = FINE ? 7.5 : 11;          // chuột: đuổi chậm hơn một chút cho mềm; cảm ứng: bám tay hơn
    var hVars = function (p) {
      var q = cl((p - .56) / .44);
      var v = {
        '--hz': ease(cl(p / .78)), '--hb': cl((p - .1) / .5), '--he': ease(cl((p - .5) / .3)),
        '--hq': RM ? 0 : q, '--hd': ease(cl((q - .72) / .28)),
        '--hs': inout(cl(p / .5)),               // hai nửa tiêu đề tách ra
        '--hl': ease(cl((p - .12) / .32)),       // câu giữa trời hiện lên
        '--hk': inout(cl((p - .08) / .5)),       // dải đen điện ảnh khép lại
        '--hn': cl((p - .34) / .34),             // logo NOW·STUDIO hiện từng chữ
        '--hp': p
      };
      var key = '';
      for (var k in v) key += v[k].toFixed(4);
      if (key === hLastW) return; hLastW = key;
      for (var k2 in v) hero.style.setProperty(k2, v[k2].toFixed(4));
    };
    whileVisible(hero, function () {
      var target = readP(hero), now = performance.now();
      var dt = hT ? Math.min(64, now - hT) / 1000 : 1 / 60; hT = now;
      if (hSm < 0 || RM) hSm = target;
      else hSm += (target - hSm) * (1 - Math.exp(-hRate * dt));
      if (Math.abs(target - hSm) < .0004) hSm = target;
      hVars(hSm);
    });
    if (FINE && !RM) {
      var tx = 0, ty = 0, cx = 0, cy = 0, praf = 0;
      var step = function () {
        cx += (tx - cx) * .07; cy += (ty - cy) * .07;
        hero.style.setProperty('--mx', cx.toFixed(3)); hero.style.setProperty('--my', cy.toFixed(3));
        praf = (Math.abs(tx - cx) > .002 || Math.abs(ty - cy) > .002) ? requestAnimationFrame(step) : 0;
      };
      hero.addEventListener('pointermove', function (e) {
        tx = (e.clientX / innerWidth - .5) * 2; ty = (e.clientY / innerHeight - .5) * 2;
        if (!praf) praf = requestAnimationFrame(step);
      });
      hero.addEventListener('pointerleave', function () { tx = ty = 0; if (!praf) praf = requestAnimationFrame(step); });
    }
  }

  /* ═════════ 2. Thanh trên, menu, form ═════════ */
  var header = $('#site-header');
  function onScrollHeader() { header && header.classList.toggle('scrolled', scrollY > 40); }
  addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  function toggleMenu(force) {
    var links = $('#nav-links'), burger = $('#burger');
    var open = typeof force === 'boolean' ? force : !links.classList.contains('open');
    links.classList.toggle('open', open);
    if (burger) { burger.setAttribute('aria-expanded', String(open)); burger.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu'); }
    document.body.style.overflow = open ? 'hidden' : '';
  }
  window.toggleMenu = toggleMenu;
  $$('#nav-links a').forEach(function (a) { a.addEventListener('click', function () { if ($('#nav-links').classList.contains('open')) toggleMenu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('#nav-links').classList.contains('open')) toggleMenu(false); });

  /* tên chương ở lề trái */
  var folio = $('.folio-t');
  if (folio && 'IntersectionObserver' in window) {
    var current = folio.textContent;
    var fo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var name = en.target.getAttribute('data-folio');
        if (!name || name === current) return;
        current = name;
        var box = folio.parentNode;
        box.classList.add('is-swapping');
        setTimeout(function () { folio.textContent = name; box.classList.remove('is-swapping'); }, 260);
      });
    }, { rootMargin: '-50% 0px -50% 0px' });
    $$('[data-folio]').forEach(function (s) { fo.observe(s); });
  }

  /* ═════════ 3. Lời ngỏ: ảnh lớn tự đổi (CMS hero.slides) + chữ sáng từng từ ═════════ */
  var slideIdx = 0, slideTimer = null, introOn = false;
  function heroSlides() { return $$('#hero-slider .slide'); }
  function heroDots() { return $$('#hero-slider .sdot'); }
  function develop(s) {
    if (RM || !s) return;
    s.classList.add('is-developing');
    void s.offsetWidth;
    requestAnimationFrame(function () { s.classList.remove('is-developing'); });
  }
  /* chỉ tải ảnh đang xem và ảnh kế tiếp (10 ảnh lớn không tải cùng lúc) */
  function ensure(s) {
    if (!s || s.__ok) return;
    var img = s.querySelector('img'); if (!img) return;
    if (img.dataset.src) { img.setAttribute('src', img.dataset.src); img.removeAttribute('data-src'); }
    var bg = s.querySelector('.slide-bg');
    if (bg && bg.dataset.bg) { bg.style.backgroundImage = bg.dataset.bg; bg.removeAttribute('data-bg'); }
    s.__ok = true;
  }
  function goSlide(n) {
    var slides = heroSlides(), dots = heroDots();
    if (!slides.length) return;
    slideIdx = (n + slides.length) % slides.length;
    ensure(slides[slideIdx]); ensure(slides[(slideIdx + 1) % slides.length]);
    slides.forEach(function (s, i) { s.classList.toggle('active', i === slideIdx); });
    dots.forEach(function (d, i) { d.classList.toggle('active', i === slideIdx); });
    develop(slides[slideIdx]);
  }
  /* ảnh lệch chiều khung → hiện trọn ảnh trên nền mờ của chính nó (không cắt mặt) */
  function fitSlides() {
    var box = $('.in-sticky'); if (!box) return;
    var landBox = box.clientWidth > box.clientHeight * 1.05;
    heroSlides().forEach(function (s) {
      var img = s.querySelector('img'); if (!img) return;
      var w = +img.getAttribute('width') || img.naturalWidth, h = +img.getAttribute('height') || img.naturalHeight;
      if (!w || !h) return;
      s.classList.toggle('is-fit', (w > h * 1.05) !== landBox);
    });
  }
  function startTimer() {
    if (slideTimer) clearInterval(slideTimer);
    slideTimer = null;
    /* ảnh đổi theo nhịp cuộn (khối 3b), không tự chạy theo giờ */
  }
  function initHeroSlider() {
    var slides = heroSlides();
    slides.forEach(function (s, i) {
      var img = s.querySelector('img');
      if (!img) return;
      var src = img.getAttribute('src') || img.dataset.src;
      var sized = cloudSized(src, 1800);
      img.setAttribute('decoding', 'async');
      img.setAttribute('loading', 'lazy');
      if (i < 2 || img.complete && img.naturalWidth) img.setAttribute('src', sized);
      else { img.dataset.src = sized; img.removeAttribute('src'); }
      if (!s.querySelector('.slide-bg')) {
        var bg = document.createElement('div');
        bg.className = 'slide-bg'; bg.setAttribute('aria-hidden', 'true');
        var u = 'url("' + cloudSized(src, 400).replace(/"/g, '%22') + '")';
        if (i < 2) bg.style.backgroundImage = u; else bg.dataset.bg = u;
        s.insertBefore(bg, img);
      }
      s.__ok = i < 2;
      img.addEventListener('load', fitSlides, { once: true });
    });
    fitSlides();
    slideIdx = 0;
    slides.forEach(function (s, i) { s.classList.toggle('active', i === 0); });
    heroDots().forEach(function (d, i) { d.classList.toggle('active', i === 0); });
    startTimer();
  }
  function goSlideByScroll(n) {
    var sec = $('#intro'), slides = heroSlides();
    if (!sec || slides.length < 2) return goSlide(n);
    var span = sec.offsetHeight - innerHeight, top = sec.getBoundingClientRect().top + scrollY;
    n = (n + slides.length) % slides.length;
    scrollTo({ top: top + span * (.06 + n / (slides.length - 1) * .82), behavior: RM ? 'auto' : 'smooth' });
  }
  window.goSlide = goSlideByScroll;
  window.initHeroSlider = initHeroSlider;
  initHeroSlider();

  var intro = $('#intro'), inBody = intro && $('.in-body', intro), words = [];
  function wrapWords() {
    if (inBody && inBody.isContentEditable) return;   /* đang sửa chữ ở chế độ /sua */
    if (!inBody || $('.wd', inBody)) { words = inBody ? $$('.wd', inBody) : []; return; }
    var walker = document.createTreeWalker(inBody, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = walker.nextNode())) if (n.nodeValue.trim()) nodes.push(n);
    nodes.forEach(function (node) {
      var frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        var sp = document.createElement('span'); sp.className = 'wd'; sp.textContent = part; frag.appendChild(sp);
      });
      node.parentNode.replaceChild(frag, node);
    });
    words = $$('.wd', inBody);
    litCount = -1;
  }
  var litCount = -1;
  if (intro) {
    wrapWords();
    if (inBody) new MutationObserver(function () { requestAnimationFrame(wrapWords); }).observe(inBody, { childList: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) {
      introOn = en[0].isIntersecting; startTimer();
    }).observe(intro);
    whileVisible(intro, function () {
      if (isMobile()) return;   /* điện thoại: chữ cuộn tự nhiên, không sáng từng từ */
      var r = intro.getBoundingClientRect(), vh = innerHeight;
      intro.style.setProperty('--in-p', cl(-r.top / Math.max(1, r.height - vh)).toFixed(4));
      if (!inBody || !words.length) return;
      var b = inBody.getBoundingClientRect();
      var q = cl((vh * .72 - b.top) / Math.max(1, b.height));
      var lit = RM ? words.length : Math.round(q * words.length);
      if (lit === litCount) return;
      for (var i = 0; i < words.length; i++) if (words[i]) words[i].classList.toggle('on', i < lit);
      litCount = lit;
    });
  }
  addEventListener('resize', fitSlides, { passive: true });

  /* ═════════ 3b. Lời ngỏ: ảnh bên trái đổi theo nhịp cuộn ═════════
     Ảnh kế tiếp kéo lên từ mép dưới như lật trang album, ảnh trước lùi vào trong và tối đi. Chữ bên phải giữ nguyên nội dung, chỉ trôi chậm lại cho đi cùng nhịp với ảnh. */
  var inSec = $('#intro'), inSlider = $('#hero-slider');
  if (inSec && inSlider) {
    var inLast = -1;
    var paintIntro = function () {
      var slides = heroSlides(), n = slides.length; if (!n) return;
      if (isMobile()) {
        inSlider.classList.remove('is-scroll');
        var rr = inSec.getBoundingClientRect(), pp = cl(-rr.top / Math.max(1, rr.height - innerHeight * .9));
        var ci = Math.min(n - 1, Math.floor(pp * n));
        if (ci === inLast) return; inLast = ci;
        ensure(slides[ci]); ensure(slides[Math.min(n - 1, ci + 1)]);
        slides.forEach(function (sl, i) { sl.classList.toggle('active', i === ci); sl.style.removeProperty('--e'); sl.style.removeProperty('--nx'); });
        heroDots().forEach(function (d, i) { d.classList.toggle('active', i === ci); });
        return;
      }
      inSlider.classList.add('is-scroll');
      inSec.style.setProperty('--n', Math.min(n, 7));
      var r = inSec.getBoundingClientRect(), span = Math.max(1, r.height - innerHeight);
      var p = cl(-r.top / span);
      if (p === inLast) return; inLast = p;
      var f = n > 1 ? cl((p - .06) / .82) * (n - 1) : 0;
      if (RM) f = Math.round(f);
      var cur = Math.min(n - 1, Math.round(f));
      slides.forEach(function (sl, i) {
        var e = i === 0 ? 1 : cl(f - (i - 1)), nx = i + 1 < n ? cl(f - i) : 0;
        if (f > i - 1.6) ensure(sl);
        sl.style.setProperty('--e', (RM ? (e > .5 ? 1 : 0) : inout(e)).toFixed(4));
        sl.style.setProperty('--nx', (RM ? 0 : nx).toFixed(4));
        sl.style.zIndex = i + 1;
        sl.classList.toggle('active', i === cur);
      });
      heroDots().forEach(function (d, i) { d.classList.toggle('active', i === cur); });
      inSec.style.setProperty('--inp', (n > 1 ? f / (n - 1) : 1).toFixed(4));
      var flow = $('.in-flow', inSec);
      if (flow) {
        var vh = innerHeight, hc = flow.offsetHeight, q = cl(p / .94);
        var tt = vh * .6 + (vh * .36 - hc - vh * .6) * q;
        flow.style.setProperty('--tt', tt.toFixed(1) + 'px');
      }
    };
    new MutationObserver(function () { inLast = -1; requestAnimationFrame(paintIntro); }).observe(inSlider, { childList: true });
    whileVisible(inSec, paintIntro, '10% 0px');
  }

  /* ═════════ 4. Bộ máy cuộn ═════════ */
  var sc = window.ScrollCraft ? window.ScrollCraft.mount(document.body) : null;

  /* ═════════ 5. Feedback: chồng thư, mỗi nấc cuộn đọc xong một lá ═════════ */
  var fb = $('#feedback'), fvAct = fb && $('.fv-act', fb), fvDeck = fb && $('.fv-deck', fb), fvFlow = fb && $('#fr-flow', fb);
  if (fb && fvAct && fvDeck && fvFlow) {
    var fvCards = [], fvLast = -1, fvSayI = -1, fvSays = [], fvOrder = [], fvSayIdx = [];   /* fvOrder: thứ tự trong CMS (#fr-flow chia 2 cột nên thứ tự DOM bị xen kẽ) */
    var fvSayEl = $('.fv-say', fb);
    var JIT = [-7, 5, -3, 8, -5, 4, -8, 3, -4, 6];
    var MAXC = 9;
    var loadSays = function () {
      var P = window.NOWPROOFS;
      fvSays = (P && P.defaultSlogans && P.defaultSlogans.slice ? P.defaultSlogans.slice() : []).map(function (x) { return typeof x === 'string' ? x : (x && x.text) || ''; }).filter(Boolean);
      fetch('content/feedback-proofs.json', { cache: 'force-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        var f = j && (j.fields || j);
        if (f && Array.isArray(f.items)) { fvOrder = f.items.map(function (x) { return x && x._id; }); buildDeck(); }
        var raw = f && Array.isArray(f.slogans) ? f.slogans : [];
        var sl = raw.filter(function (x) { return x && x.show !== false && String(x.text || '').trim(); });
        if (sl.length) { fvSayIdx = sl.map(function (x) { return raw.indexOf(x); }); fvSays = sl.map(function (x) { return String(x.text).trim(); }); fvSayI = -1; fvLast = -1; paintFb(); }
      }).catch(function () {});
    };
    var sizeCards = function () {
      var mob = isMobile(), W = innerWidth, H = innerHeight;
      var bw = mob ? W * .78 : Math.min(W * .4, 1000), bh = mob ? H * .5 : H * .66;
      fvCards.forEach(function (cd) {
        var r = cd.__ar || 1.6, w = bw, h = w * r;
        if (h > bh) { h = bh; w = h / r; }
        cd.style.setProperty('--w', Math.round(w) + 'px'); cd.style.setProperty('--h', Math.round(h) + 'px');
      });
    };
    var buildDeck = function () {
      var items = $$('.fr-item', fvFlow);
      var ord = window.NOWPROOFS && window.NOWPROOFS.order;   /* thứ tự mới nhất (chế độ sửa đổi chỗ) */
      if (ord && ord.length) fvOrder = ord;
      if (fvOrder.length) items.sort(function (a, b) { var x = fvOrder.indexOf(a.dataset.id), y = fvOrder.indexOf(b.dataset.id); return (x < 0 ? 1e9 : x) - (y < 0 ? 1e9 : y); });
      items = items.slice(0, MAXC);
      fvDeck.replaceChildren();
      fvCards = items.map(function (it, i) {
        var src = $('img', it), cap = $('.fr-cap', it);
        var cd = document.createElement('figure');
        cd.className = 'fv-card'; cd.setAttribute('role', 'listitem'); cd.tabIndex = -1;
        var w = +src.getAttribute('width') || 900, hh = +src.getAttribute('height') || 1440;
        cd.__ar = hh / w; cd.__src = it;
        cd.innerHTML = '<div class="fv-img"><img alt="' + (src.getAttribute('alt') || 'Feedback của khách') .replace(/"/g, '&quot;') + '" decoding="async"' + (i < 3 ? '' : ' loading="lazy"') + '></div>' + (cap ? '<span class="fv-cap">' + cap.textContent + '</span>' : '');
        $('img', cd).src = src.currentSrc || src.getAttribute('src') || '';
        if (src.hasAttribute('data-cms-img')) $('img', cd).setAttribute('data-cms-img', src.getAttribute('data-cms-img'));
        cd.style.setProperty('--jit', JIT[i % JIT.length]);
        cd.style.zIndex = 100 - i;
        cd.addEventListener('click', function () { var b = $('.fr-open', it); if (b) b.click(); });
        cd.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cd.click(); } });
        fvDeck.appendChild(cd);
        return cd;
      });
      sizeCards(); fvLast = -1; paintFb();
    };
    var paintFb = function () {
      var n = fvCards.length; if (!n) return;
      var p = readP(fvAct);
      if (p === fvLast) return; fvLast = p;
      var mob = isMobile(), W = innerWidth, H = innerHeight;
      var f = cl((p - .04) / .88) * (n - 1);
      if (RM) f = Math.round(f);
      var cur = Math.min(n - 1, Math.round(f));
      fvCards.forEach(function (cd, i) {
        var d = i - f, x, y, r, s, o, jit = +cd.style.getPropertyValue('--jit');
        if (d >= 0) {   /* còn trong chồng: lá sau nấp sau lá trước, lệch nhẹ */
          var k = Math.min(d, 3);
          x = k * (mob ? 10 : 26); y = k * (mob ? -10 : -12); r = k * (jit > 0 ? 2.2 : -2.2); s = 1 - k * .05; o = d > 3.2 ? 0 : 1;
        } else {        /* đã đọc: đặt sang bên trái, thu nhỏ, nằm nghiêng như thư đã mở */
          var t = Math.min(-d, 1), e = ease(t), far = Math.max(0, -d - 1);
          if (mob) { x = -e * W * .62; y = -e * H * .08; }
          else { x = -e * (W * .66 - W * .445); y = -e * H * .05 + far * 6; }
          r = e * (jit * 1.4 - 4); s = 1 - e * (mob ? .3 : .55); o = mob ? 1 - e : (far > 2.6 ? 0 : 1);
        }
        cd.style.setProperty('--x', x.toFixed(1) + 'px'); cd.style.setProperty('--y', y.toFixed(1) + 'px');
        cd.style.setProperty('--r', r.toFixed(2) + 'deg'); cd.style.setProperty('--s', s.toFixed(3)); cd.style.setProperty('--o', o.toFixed(3));
        cd.style.zIndex = d >= 0 ? 100 - i : 10 + i;
        var on = i === cur;
        if (on !== cd.classList.contains('is-cur')) { cd.classList.toggle('is-cur', on); cd.tabIndex = on ? 0 : -1; cd.setAttribute('aria-label', on ? 'Xem lớn lời nhắn này' : ''); }
      });
      fb.style.setProperty('--fvp', (n > 1 ? f / (n - 1) : 1).toFixed(3));
      if (!fvSays.length && window.NOWPROOFS && window.NOWPROOFS.defaultSlogans) fvSays = window.NOWPROOFS.defaultSlogans.slice();
      if (fvSayEl && fvSays.length) {
        var si = Math.floor(f / 3) % fvSays.length;
        if (si !== fvSayI && !fvSayEl.isContentEditable) {   /* đang gõ sửa câu này thì không đổi câu */
          fvSayI = si; fvSayEl.classList.add('is-swap');
          clearTimeout(fvSayEl.__t);
          fvSayEl.__t = setTimeout(function () {
            if (fvSayEl.isContentEditable) return;
            fvSayEl.textContent = fvSays[si]; fvSayEl.classList.remove('is-swap');
            if (fvSayIdx[si] != null) { fvSayEl.setAttribute('data-cms-txt', 'proofs|slogans.' + fvSayIdx[si] + '.text'); fvSayEl.setAttribute('data-fmt', 'plain'); }
          }, fvSayEl.textContent ? 260 : 0);
        }
      }
    };
    new MutationObserver(function () { clearTimeout(fb.__bt); fb.__bt = setTimeout(buildDeck, 60); }).observe(fvFlow, { childList: true, subtree: true });
    addEventListener('resize', function () { clearTimeout(fb.__rt); fb.__rt = setTimeout(function () { sizeCards(); fvLast = -1; paintFb(); }, 150); }, { passive: true });
    loadSays(); buildDeck();
    whileVisible(fb, paintFb, '15% 0px');
  }

  /* ═════════ 6. Khoảnh khắc: đặt từng tấm ảnh in xuống bàn ═════════ */
  var fs = $('#featured'), grid = fs && $('.f-grid', fs);
  var figs = [], lastP = -1, fsNear = false;
  var ROT = [-3.2, 2.6, -1.4, 3.8, -2.4, 1.6, -3.8, 2.9, -1.1, 3.3, -2.8, 1.2];
  var FROM = [[0, 80], [70, 14], [-60, 46], [40, 76], [-74, 10], [16, 84], [76, 40], [-40, 78], [60, -30], [-70, -20]];
  function collectFigs() {
    figs = grid ? $$('.g-fig', grid) : [];
    figs.forEach(function (f, i) {
      var im = $('img', f);
      if (im) im.sizes = '(max-width: 860px) 100vw, 70vw';
      if (im && fsNear) im.loading = 'eager';
      var fr = FROM[i % FROM.length];
      f.style.setProperty('--rot', ROT[i % ROT.length] + 'deg');
      f.style.setProperty('--fx', fr[0] + 'vw');
      f.style.setProperty('--fy', fr[1] + 'vh');
      f.style.setProperty('--z', String(i + 1));
    });
    lastP = -1; paintPile();
  }
  function paintPile() {
    if (!fs || !figs.length) return;
    var p = readP(fs);
    if (p === lastP) return;
    lastP = p;
    var n = figs.length, last = .86;
    var t = figs.map(function (f, i) {
      if (i === 0) return 1;
      var a = (i - 1) / Math.max(n - 1, 1) * last, b = i / Math.max(n - 1, 1) * last;
      return ease(cl((p - a) / (b - a)));
    });
    figs.forEach(function (f, i) {
      var d = 0;
      for (var j = i + 1; j < n; j++) d += t[j];
      f.style.setProperty('--t', t[i].toFixed(4));
      f.style.setProperty('--d', d.toFixed(3));
      f.toggleAttribute('inert', t[i] < .5 || d > .5);
    });
  }
  if (fs && grid) {
    new MutationObserver(function () { requestAnimationFrame(collectFigs); }).observe(grid, { childList: true });
    if ('IntersectionObserver' in window) {
      var near = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        fsNear = true; near.disconnect();
        figs.forEach(function (f) { var im = $('img', f); if (im) im.loading = 'eager'; });
      }, { rootMargin: '120% 0px' });
      near.observe(fs);
    } else fsNear = true;
    collectFigs();
    whileVisible(fs, paintPile, '20% 0px');
  }

  /* ═════════ 7. Câu chuyện: khung ngắm, mỗi nấc cuộn một lần bấm máy ═════════ */
  var ed = $('#editorial');
  var evAct = ed && $('.ev-act', ed);
  if (evAct) {
    var view = $('.ev-view', ed), mask = $('.ev-mask', ed), shotsBox = $('.ev-shots', ed), blink = $('.ev-blink', ed);
    var reel = $('.ev-reel', ed), strip = $('.ev-strip', ed), countB = $('.ev-count b', ed), countS = $('.ev-count span', ed), capEl = $('.ev-cap', ed);
    var brs = $$('.ev-br', ed), evCols = $('.e-cols', ed);
    var shots = [], rects = [], thumbs = [], evLast = -1, evCur = -1, evNear = false;

    var firstSrc = function (srcset, fallback) {
      if (!srcset) return fallback;
      var first = srcset.split(',')[0].trim().split(' ')[0];
      return first || fallback;
    };
    var ratioFrom = function (fig, img) {
      var ar = fig && fig.style.aspectRatio;
      if (ar) { var m = ar.split('/'); var r = parseFloat(m[0]) / parseFloat(m[1] || 1); if (r > 0) return r; }
      if (img && img.naturalWidth) return img.naturalWidth / img.naturalHeight;
      return 1.5;
    };
    /* đọc ảnh mà gallery.js đã vẽ: xếp xen kẽ các cột (trái, giữa, phải, trái...) cho nhịp kể đa dạng */
    var collectShots = function () {
      var cols = $$('.e-col', evCols).map(function (c) { return $$('.e-unit', c); });
      var list = [], max = Math.max.apply(null, cols.map(function (c) { return c.length; }).concat(0));
      for (var r = 0; r < max; r++) cols.forEach(function (c) { if (c[r]) list.push(c[r]); });
      shotsBox.innerHTML = ''; reel.innerHTML = '';
      shots = list.map(function (u, i) {
        var fig = $('.g-fig', u), im = $('img', u), cap = $('.e-cap', u);
        var el = document.createElement('img');
        el.className = 'ev-shot'; el.alt = im ? im.alt : ''; el.decoding = 'async';
        el.sizes = '(max-width: 860px) 100vw, 66vw';
        el.dataset.srcset = im ? (im.getAttribute('srcset') || '') : '';
        el.dataset.src = im ? im.getAttribute('src') : '';
        shotsBox.appendChild(el);
        var th = document.createElement('img');
        th.alt = ''; th.loading = 'lazy'; th.decoding = 'async';
        th.src = firstSrc(el.dataset.srcset, el.dataset.src);
        reel.appendChild(th); thumbs[i] = th;
        return { el: el, r: ratioFrom(fig, im), lb: fig ? fig.getAttribute('data-lb') : null,
                 alt: im ? im.alt : '', cap: cap ? cap.textContent : '', ok: false };
      });
      thumbs.length = shots.length;
      if (countS) countS.textContent = '/ ' + (shots.length < 10 ? '0' : '') + shots.length;
      layoutShots();
      if (evNear) { ensureShot(0); ensureShot(1); }
    };
    var ensureShot = function (i) {
      var s = shots[i]; if (!s || s.ok) return;
      s.ok = true;
      if (s.el.dataset.srcset) s.el.srcset = s.el.dataset.srcset;
      s.el.src = s.el.dataset.src;
    };
    /* mỗi ảnh nằm vừa khung theo đúng tỉ lệ của nó */
    var layoutShots = function () {
      var W = view.clientWidth, H = view.clientHeight;
      rects = shots.map(function (s) {
        var w = Math.min(W, H * s.r), h = w / s.r;
        var x = (W - w) / 2, y = (H - h) / 2;
        s.el.style.left = x + 'px'; s.el.style.top = y + 'px'; s.el.style.width = w + 'px'; s.el.style.height = h + 'px';
        return { x: x, y: y, w: w, h: h, W: W, H: H };
      });
      evLast = -1; paintEditorial();
    };
    var setTxt = function (i) {
      if (i === evCur || !shots[i]) return;
      evCur = i;
      var n = i + 1;
      countB.textContent = (n < 10 ? '0' : '') + n;
      var s = shots[i];
      capEl.innerHTML = '';
      capEl.appendChild(document.createTextNode(s.alt || ''));
      if (s.cap) { var it = document.createElement('i'); it.textContent = s.cap; capEl.appendChild(it); }
      if (s.lb != null) view.setAttribute('data-lb', s.lb); else view.removeAttribute('data-lb');
      thumbs.forEach(function (t, k) { if (t) t.classList.toggle('on', k === i); });
    };
    var paintEditorial = function () {
      var n = shots.length; if (!n || !rects.length) return;
      var p = readP(evAct);
      if (p === evLast) return;
      evLast = p;
      var f = cl((p - .03) / .92) * (n - 1);
      var i = Math.min(Math.floor(f), n - 1), u = f - i;
      var k = i >= n - 1 ? 0 : (RM ? (u > .5 ? 1 : 0) : inout(cl((u - .5) / .5)));
      if (evNear) { ensureShot(i); ensureShot(i + 1); ensureShot(i + 2); }
      for (var q = 0; q < n; q++) {
        var el = shots[q].el, o = 0, sc = 1;
        if (q === i) { o = 1 - k; sc = 1 + u * .035 + k * .02; }
        else if (q === i + 1) { o = k; sc = 1.06 - k * .06; }
        if (RM) sc = 1;
        var key = o.toFixed(3) + sc.toFixed(4);
        if (el.__k !== key) { el.__k = key; el.style.opacity = o.toFixed(3); el.style.transform = 'scale(' + sc.toFixed(4) + ')'; }
      }
      /* khung ngắm đổi hình theo ảnh kế tiếp */
      var A = rects[i], B = rects[Math.min(i + 1, n - 1)];
      var x = A.x + (B.x - A.x) * k, y = A.y + (B.y - A.y) * k, w = A.w + (B.w - A.w) * k, h = A.h + (B.h - A.h) * k;
      mask.style.setProperty('--ct', y.toFixed(1) + 'px'); mask.style.setProperty('--cb', (A.H - y - h).toFixed(1) + 'px');
      mask.style.setProperty('--cl', x.toFixed(1) + 'px'); mask.style.setProperty('--cr', (A.W - x - w).toFixed(1) + 'px');
      var pad = 10, bs = 26;
      if (brs[0]) brs[0].style.transform = 'translate(' + (x - pad) + 'px,' + (y - pad) + 'px)';
      if (brs[1]) brs[1].style.transform = 'translate(' + (x + w + pad - bs) + 'px,' + (y - pad) + 'px)';
      if (brs[2]) brs[2].style.transform = 'translate(' + (x - pad) + 'px,' + (y + h + pad - bs) + 'px)';
      if (brs[3]) brs[3].style.transform = 'translate(' + (x + w + pad - bs) + 'px,' + (y + h + pad - bs) + 'px)';
      /* gương lật: chớp tối giữa hai ảnh; ô lấy nét hiện ngay sau khi ảnh mới vào */
      blink.style.opacity = RM ? 0 : (Math.sin(Math.PI * k) * .55).toFixed(3);
      var af = RM ? 0 : cl(1 - Math.abs(u - .12) / .12);
      view.style.setProperty('--af', af.toFixed(3));
      setTxt(k > .5 ? i + 1 : i);
      /* dải phim: ảnh đang xem nằm giữa */
      if (thumbs[0]) {
        var tw = thumbs[0].offsetWidth + 6;
        reel.style.transform = 'translate3d(' + (strip.clientWidth / 2 - tw / 2 - f * tw).toFixed(1) + 'px,0,0)';
      }
      ed.classList.toggle('is-late', f / Math.max(n - 1, 1) > .62);
    };
    if (evCols) new MutationObserver(function () { requestAnimationFrame(collectShots); }).observe(evCols, { childList: true });
    if ('IntersectionObserver' in window) {
      var evIo = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        evNear = true; evIo.disconnect(); ensureShot(0); ensureShot(1);
      }, { rootMargin: '100% 0px' });
      evIo.observe(ed);
    } else evNear = true;
    collectShots();
    whileVisible(evAct, paintEditorial, '10% 0px');
    addEventListener('resize', function () { clearTimeout(ed.__rt); ed.__rt = setTimeout(layoutShots, 150); }, { passive: true });
  }

  /* ═════════ 8. Trọn gói: biểu tượng NOW mở như ống kính, dịch vụ bay ra hai bên ═════════ */
  var sv = $('#services');
  if (sv) {
    var stage = $('.px-stage', sv), core = $('.px-core', sv), svg = $('.px-lines', sv), sgrid = $('.services-grid', sv);
    var cards = [], spots = [], svLast = -1, NS = 'http://www.w3.org/2000/svg';

    var iconOf = function (c) {
      var u = c.querySelector('.service-icon use, .service-icon');
      var html = c.querySelector('.service-icon') ? c.querySelector('.service-icon').innerHTML : '';
      var icons = (window.NOWSERVICES && window.NOWSERVICES.icons) || {};
      for (var k in icons) if (icons[k] === html) return k;
      var name = (c.querySelector('.service-name') || {}).textContent || '';
      if (/make|trang điểm/i.test(name)) return 'makeup';
      if (/soiree|veston|váy|vest|dress/i.test(name)) return 'dress';
      if (/photo|film|chụp|quay/i.test(name)) return 'camera';
      if (/hoàn thiện|retouch|chỉnh/i.test(name)) return 'retouch';
      return '';
    };

    var layoutServices = function () {
      cards = $$('.service-card', sgrid).filter(function (c) { return c.offsetParent !== null || getComputedStyle(c).display !== 'none'; })
        .filter(function (c) { return getComputedStyle(c).display !== 'none'; });
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var W = stage.clientWidth, H = stage.clientHeight, gut = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gut')) || 40;
      var mob = isMobile();
      /* thẻ chia đều hai bên biểu tượng: 01 trên-trái, 02 trên-phải, 03 dưới-trái, 04 dưới-phải */
      spots = cards.map(function (c, i) {
        var num = c.querySelector('.service-num'); if (num) num.textContent = (i < 9 ? '0' : '') + (i + 1);
        var side = i % 2 ? 'R' : 'L', row = Math.floor(i / 2);
        var path = document.createElementNS(NS, 'path'); path.setAttribute('pathLength', '1'); svg.appendChild(path);
        var dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', '3.5'); svg.appendChild(dot);
        return { c: c, side: side, row: row, path: path, dot: dot, w: c.offsetWidth, h: c.offsetHeight };
      });
      var rows = Math.ceil(spots.length / 2);
      if (mob) {
        spots.forEach(function (s) { s.a = [.5, .5]; s.x = gut; s.y = H - s.h - 22; });
      } else {
        var cs = getComputedStyle(core), cH = core.offsetHeight, cCy = core.offsetTop, cCx = W / 2;
        var rowH = [], gapY = 26;
        for (var r = 0; r < rows; r++) rowH[r] = Math.max.apply(null, spots.filter(function (s) { return s.row === r; }).map(function (s) { return s.h; }));
        var total = rowH.reduce(function (a2, b2) { return a2 + b2; }, 0) + gapY * (rows - 1);
        var y0 = cCy - total / 2;
        spots.forEach(function (s) {
          var yy = y0; for (var r2 = 0; r2 < s.row; r2++) yy += rowH[r2] + gapY;
          s.y = yy + (rowH[s.row] - s.h) / 2;
          s.x = s.side === 'L' ? Math.max(gut, cCx - cH / 2 - 56 - s.w) : Math.min(W - gut - s.w, cCx + cH / 2 + 56);
          var dy = rows > 1 ? (s.row / (rows - 1) - .5) * .3 : 0;
          s.a = [s.side === 'L' ? .4 : .6, .5 + dy];
        });
      }
      spots.forEach(function (s) { s.c.style.setProperty('--tx', s.x + 'px'); s.c.style.setProperty('--ty', s.y + 'px'); });
      svLast = -1;
      paintServices();
    };

    var paintServices = function () {
      if (!spots.length) return;
      var p = RM ? 1 : readP(sv);
      if (p === svLast) return;
      svLast = p;
      sv.style.setProperty('--px-k', p.toFixed(4));
      var sr = stage.getBoundingClientRect(), cr = core.getBoundingClientRect(), n = spots.length, mob = isMobile();
      var a0 = .1, a1 = .84, seg = (a1 - a0) / n;
      spots.forEach(function (s, i) {
        var t = RM ? 1 : ease(cl((p - (a0 + i * seg)) / (seg * .85)));
        var o = 0;
        if (mob && i < n - 1) o = ease(cl((p - (a0 + (i + 1) * seg)) / (seg * .45)));
        if (mob && i === n - 1) o = cl((p - .9) / .05);
        var ax = cr.left - sr.left + s.a[0] * cr.width, ay = cr.top - sr.top + s.a[1] * cr.height;
        s.c.style.setProperty('--ax', ax + 'px'); s.c.style.setProperty('--ay', ay + 'px');
        s.c.style.setProperty('--t', t.toFixed(4)); s.c.style.setProperty('--o', o.toFixed(3));
        /* đường chỉ: từ điểm neo tới mép gần nhất của thẻ (vị trí thẻ đang bay) */
        var cx = ax + (s.x - ax) * t, cy = ay + (s.y - ay) * t, sc2 = .35 + t * .65;
        var ex, ey;
        if (mob) { ex = cx + 24; ey = cy; }
        else { ex = s.side === 'L' ? cx + s.w * sc2 : cx; ey = cy + s.h * sc2 / 2; }
        var mx = ax + (ex - ax) * .5;
        s.path.setAttribute('d', 'M' + ax.toFixed(1) + ' ' + ay.toFixed(1) + ' C' + mx.toFixed(1) + ' ' + ay.toFixed(1) + ' ' + mx.toFixed(1) + ' ' + ey.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1));
        var vis = (1 - o);
        s.path.style.strokeDashoffset = (1 - cl(t * 1.4)).toFixed(3);
        s.path.style.opacity = vis.toFixed(3);
        s.dot.setAttribute('cx', ax.toFixed(1)); s.dot.setAttribute('cy', ay.toFixed(1));
        s.dot.style.opacity = (cl(t * 4) * vis).toFixed(3);
      });
    };
    if (sgrid) new MutationObserver(function () { requestAnimationFrame(layoutServices); }).observe(sgrid, { childList: true });
    layoutServices();
    whileVisible(sv, paintServices, '10% 0px');
    addEventListener('resize', function () { clearTimeout(sv.__rt); sv.__rt = setTimeout(layoutServices, 150); }, { passive: true });
  }

  /* ═════════ 9. Cẩm nang (bản 2): mục lục tạp chí + khung ảnh trượt theo bài đang đọc ═════════ */
  var blog = $('#blog'), glList = blog && $('.gl-list', blog);
  if (blog && glList) {
    var glChips = $('.gl-chips', blog), glFrame = $('.gl-frame', blog), glImgs = glFrame ? $$('.gl-shot img', glFrame) : [];
    var glRows = [], glOn = -1, glHover = -1, glCat = 'all', glFront = 0, glY = -1, G0 = null;
    var LIMIT = 6;
    var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var renderRows = function () {
      var G = G0; if (!G) return;
      var list = G.getArticles({ category: glCat, limit: LIMIT });
      glList.innerHTML = list.length ? list.map(function (a, i) {
        var url = a.featuredImage && a.featuredImage.url || '', c = G.catOf(a.category);
        return '<li><a class="gl-row" href="' + G.esc(G.urlOf(a)) + '" data-img="' + G.esc(G.sized(url, 1100)) + '">' +
          '<span class="gl-n">' + pad2(i + 1) + '</span>' +
          '<span class="gl-cat">' + G.esc(c.name) + '</span>' +
          '<span class="gl-main"><span class="gl-t">' + G.esc(a.title) + '</span><span class="gl-x">' + G.esc(a.excerpt) + '</span></span>' +
          '<span class="gl-meta">' + (a.readingTime ? G.esc(a.readingTime) + ' phút đọc' : G.esc(G.fmtDate(a.publishedAt))) + '</span>' +
          '<span class="gl-thumb"><img loading="lazy" decoding="async" alt="' + G.esc(a.title || 'Bài viết Wedding Guide NOW Studio') + '" src="' + G.esc(G.sized(url, 300)) + '"></span>' +
          '</a></li>';
      }).join('') : '<li class="gl-empty">Chưa có bài nào trong chủ đề này.</li>';
      glRows = $$('.gl-row', glList); glOn = -1; glY = -1;
      if (glFrame) glFrame.style.visibility = glRows.length ? '' : 'hidden';
      paintGuide();
    };
    var renderChips = function () {
      var G = G0; if (!G || !glChips) return;
      var cats = G.getCategories(true) || [];
      glChips.innerHTML = cats.filter(function (c) { return c.slug === 'all' || c.count > 0; }).map(function (c) {
        return '<button type="button" data-cat="' + G.esc(c.slug) + '" aria-pressed="' + (c.slug === glCat) + '">' + G.esc(c.name) +
          (c.count != null ? '<sup>' + c.count + '</sup>' : '') + '</button>';
      }).join('');
    };
    var showImg = function (src) {
      if (!glImgs.length || !src) return;
      var cur = glImgs[glFront];
      if (cur.getAttribute('src') === src) return;
      var nxt = glImgs[1 - glFront];
      nxt.onload = null; nxt.src = src;
      var go = function () {
        if (nxt.getAttribute('src') !== src) return;
        cur.classList.remove('is-front'); cur.classList.add('is-back');
        nxt.classList.remove('is-back'); void nxt.offsetWidth; nxt.classList.add('is-front');
        glImgs.forEach(function (im) { if (im !== cur && im !== nxt) im.className = ''; });
        setTimeout(function () { if (!cur.classList.contains('is-front')) cur.classList.remove('is-back'); }, 800);
        glFront = 1 - glFront;
      };
      if (nxt.complete && nxt.naturalWidth) go(); else nxt.onload = go;
    };
    var setOn = function (i) {
      if (i === glOn || !glRows[i]) return;
      glOn = i;
      glRows.forEach(function (r, k) { r.classList.toggle('is-on', k === i); });
      if (glFrame && !isMobile()) {
        var r = glRows[i], lh = glList.offsetHeight, fh = glFrame.offsetHeight;
        var y = r.offsetTop + r.offsetHeight / 2 - fh / 2;
        glFrame.style.setProperty('--fy', Math.round(Math.max(0, Math.min(y, lh - fh))) + 'px');
        glFrame.href = r.href;
        $('.gl-fn', glFrame).textContent = pad2(i + 1);
        showImg(r.dataset.img);
      }
    };
    var paintGuide = function () {
      if (!glRows.length) return;
      if (glHover > -1) { setOn(glHover); return; }
      if (scrollY === glY && glOn > -1) return; glY = scrollY;
      var mid = innerHeight * .5, best = 0, bd = 1e9;
      glRows.forEach(function (r, k) { var b = r.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - mid); if (d < bd) { bd = d; best = k; } });
      setOn(best);
    };
    if (FINE) {
      glList.addEventListener('pointerover', function (e) { var r = e.target.closest('.gl-row'); if (r) { glHover = glRows.indexOf(r); setOn(glHover); } });
      glList.addEventListener('pointerleave', function () { glHover = -1; glY = -1; });
    }
    glList.addEventListener('focusin', function (e) { var r = e.target.closest('.gl-row'); if (r) setOn(glRows.indexOf(r)); });
    if (glChips) glChips.addEventListener('click', function (e) {
      var bt = e.target.closest('[data-cat]'); if (!bt || bt.dataset.cat === glCat) return;
      glCat = bt.dataset.cat; glHover = -1;
      $$('[data-cat]', glChips).forEach(function (x) { x.setAttribute('aria-pressed', String(x === bt)); });
      glList.classList.add('is-out');
      setTimeout(function () { renderRows(); glList.classList.remove('is-out'); }, RM ? 0 : 220);
    });
    addEventListener('resize', function () { clearTimeout(blog.__rt); blog.__rt = setTimeout(function () { var k = glOn; glOn = -1; setOn(Math.max(0, k)); }, 150); }, { passive: true });
    var bootGuide = function () {
      if (!window.Guide) return;
      window.Guide.ready(function (G) {
        G0 = G; renderChips(); renderRows();
        if (typeof window.guideRender !== 'function') window.guideRender = function (G2) { G0 = G2; renderChips(); renderRows(); };
      });
    };
    if (window.Guide) bootGuide(); else document.addEventListener('DOMContentLoaded', bootGuide);
    whileVisible(blog, paintGuide, '10% 0px');
  }

  /* ═════════ 10. Zalo: điện thoại dựng lên, tin nhắn chạy theo nhịp cuộn ═════════ */
  var zs = $('#zalo');
  if (zs && $('.zl-phone', zs)) {
    var zThread = $('.zl-thread', zs), zFlow = $('.zl-flow', zs), zReact = $('.zl-react', zs);
    var zItems = $$('.zl-msg', zs);   /* in, in, đang gõ, out, đã xem */
    var zWin = [[.2, .29], [.32, .41], [.45, .52], [.62, .7], [.74, .8]];
    var zBottoms = [], zLast = -1;
    var measureZ = function () { zBottoms = zItems.map(function (m) { return m.offsetTop + m.offsetHeight; }); zLast = -1; };
    var paintZalo = function () {
      var q = RM ? 1 : readP(zs);
      if (q === zLast) return;
      zLast = q;
      zs.style.setProperty('--zu', ease(cl(q / .22)).toFixed(4));
      var vb = 0;
      zItems.forEach(function (m, i) {
        var w = zWin[i] || [1, 1], v = ease(cl((q - w[0]) / (w[1] - w[0])));
        var layout = v;
        if (m.classList.contains('zl-typing')) { var out = cl((q - zWin[3][0]) / .04); layout = Math.max(v, out); v = v * (1 - out); }
        m.style.setProperty('--m', v.toFixed(3));
        if (layout > 0 && zBottoms[i] != null) vb = vb + (zBottoms[i] - vb) * layout;
      });
      var room = zThread.clientHeight - 28;
      zFlow.style.setProperty('--zy', Math.min(0, room - vb).toFixed(1) + 'px');
      if (zReact) zReact.style.setProperty('--rk', q > .8 ? 1 : 0);
      zs.style.setProperty('--zh', cl((q - .8) / .2).toFixed(3));
      zs.classList.toggle('is-ring', q > .86 && !RM);
    };
    measureZ();
    addEventListener('resize', function () { clearTimeout(zs.__rt); zs.__rt = setTimeout(measureZ, 150); }, { passive: true });
    whileVisible(zs, paintZalo, '10% 0px');
  }

  /* ═════════ 10b. Đặt lịch: chữ nhô lên, đường kẻ tự vẽ, phong thư mở ra ═════════ */
  var ctS = $('#contact');
  if (ctS) {
    var ctTitle = $('.contact-title', ctS), ctEnv = $('.ct-env', ctS), ctDet = $('.contact-details', ctS);
    if (ctTitle && !ctTitle.__split) {
      ctTitle.__split = true;
      var txt = ctTitle.textContent.trim().normalize('NFC'), li = 0;
      ctTitle.setAttribute('aria-label', txt);
      var holder = document.createElement('span'); holder.setAttribute('aria-hidden', 'true');
      txt.split(/\s+/).forEach(function (w, wi) {
        if (wi) holder.appendChild(document.createTextNode(' '));
        var ws = document.createElement('span'); ws.className = 'ct-w';
        Array.from(w).forEach(function (ch) {
          var sp = document.createElement('span'); sp.className = 'ct-l'; sp.style.setProperty('--i', li++); sp.textContent = ch; ws.appendChild(sp);
        });
        holder.appendChild(ws);
      });
      ctTitle.textContent = ''; ctTitle.appendChild(holder);
    }
    var ctKey = '';
    var paintContact = function () {
      var vh = innerHeight, atEnd = scrollY + vh >= document.documentElement.scrollHeight - 4;
      var prog = function (el, from, len) { return el ? cl((vh * from - el.getBoundingClientRect().top) / (vh * len)) : 1; };
      var tq = RM ? 1 : ease(prog(ctTitle, .95, .5)), dq = RM ? 1 : prog(ctDet, .98, .5);
      var e = RM || atEnd ? 1 : prog(ctEnv, 1.05, .85);
      var key = tq.toFixed(3) + dq.toFixed(3) + e.toFixed(3);
      if (key === ctKey) return;
      ctKey = key;
      ctS.style.setProperty('--ct', tq.toFixed(3));
      ctS.style.setProperty('--cd', dq.toFixed(3));
      if (ctEnv) {
        var ef = ease(cl(e / .3)), eu = ease(cl((e - .24) / .56)), ed = ease(cl((e - .8) / .2));
        ctEnv.style.setProperty('--ef', ef.toFixed(3));
        ctEnv.style.setProperty('--eu', eu.toFixed(3));
        ctEnv.style.setProperty('--ed', ed.toFixed(3));
        ctEnv.classList.toggle('is-open', ef > .5);
        ctEnv.classList.toggle('is-done', ed >= .999);
      }
    };
    whileVisible(ctS, paintContact, '10% 0px');
  }

  /* nút Zalo nổi: hiện sau phần mở đầu, ẩn khi đang ở khu vực Zalo */
  var zf = $('.zl-float');
  if (zf) {
    var zTick = false, zInView = false;
    var paintZ = function () {
      zTick = false;
      var past = hero ? scrollY > hero.offsetTop + hero.offsetHeight - innerHeight * .6 : scrollY > innerHeight;
      zf.classList.toggle('is-on', past && !zInView);
    };
    if (zs && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { zInView = en[0].isIntersecting; paintZ(); }, { threshold: 0, rootMargin: '-30% 0px -30% 0px' }).observe(zs);
    }
    addEventListener('scroll', function () { if (!zTick) { zTick = true; requestAnimationFrame(paintZ); } }, { passive: true });
    paintZ();
  }

  /* ═════════ 12. Quy trình: từng bước hiện ra, đường nối tự vẽ ═════════ */
  var pcs = $('#process');
  if (pcs) {
    var pSteps = $$('.pc-step', pcs), pPath = $('.pc-line path', pcs), pLast = '';
    var layoutLine = function () {
      if (!pPath || isMobile()) return;
      var b = pcs.getBoundingClientRect();
      var pts = pSteps.map(function (st) { var n = $('.pc-n', st).getBoundingClientRect(); return [n.right - b.left + 14, n.top - b.top + n.height * .55]; });
      var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], q = pts[i], mx = (a[0] + q[0]) / 2;
        d += ' C' + mx.toFixed(1) + ' ' + a[1].toFixed(1) + ' ' + (q[0] - 60).toFixed(1) + ' ' + q[1].toFixed(1) + ' ' + (q[0] - 24).toFixed(1) + ' ' + q[1].toFixed(1);
      }
      pPath.setAttribute('d', d); pPath.setAttribute('pathLength', '1');
    };
    var paintProcess = function () {
      var vh = innerHeight, key = '';
      pSteps.forEach(function (st) {
        var r = st.getBoundingClientRect();
        var k = RM ? 1 : ease(cl((vh * .96 - r.top) / (vh * .36)));
        key += k.toFixed(2);
        st.style.setProperty('--pk', k.toFixed(3));
      });
      var br = pcs.getBoundingClientRect();
      var pl = RM ? 1 : cl((vh * .8 - br.top) / (br.height * .85));
      pcs.style.setProperty('--pl', pl.toFixed(3));
      pLast = key;
    };
    setTimeout(layoutLine, 300);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutLine);
    addEventListener('resize', function () { clearTimeout(pcs.__rt); pcs.__rt = setTimeout(layoutLine, 150); }, { passive: true });
    whileVisible(pcs, paintProcess, '10% 0px');
  }

  /* ═════════ 13. Đoạn kết: từng chữ của câu hỏi sáng dần theo nhịp cuộn ═════════ */
  var cls = $('#closing'), clq = cls && $('.cl-q', cls);
  if (cls && clq) {
    var words = clq.textContent.trim().split(/\s+/);
    clq.setAttribute('aria-label', clq.textContent.trim());
    clq.innerHTML = words.map(function (w, i) {
      var em = /^(giữ|lại|ngày|này\?)$/.test(w) && i >= words.length - 4;
      return '<span class="w' + (em ? ' em' : '') + '" aria-hidden="true">' + w + '</span>';
    }).join(' ');
    var wEls = $$('.w', clq), cLast = -1;
    var paintClosing = function () {
      var p = RM ? 1 : readP(cls);
      if (p === cLast) return; cLast = p;
      var k = cl(p * 1.25);
      cls.style.setProperty('--clk', k.toFixed(4));
      var n = wEls.length;
      wEls.forEach(function (w, i) { w.style.setProperty('--wk', cl((k * .78 - i / n * .62) * 5).toFixed(3)); });
    };
    whileVisible(cls, paintClosing, '10% 0px');
  }

  /* ═════════ 14. Nút đổi màu (cam / xanh / vàng): lưu lựa chọn, áp cho mọi trang ═════════ */
  var tone = $('.tone');
  if (tone && window.NOWTHEME) {
    var markTone = function () {
      var cur = window.NOWTHEME.current();
      $$('[data-tone]', tone).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tone === cur)); });
    };
    tone.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tone]'); if (!b) return;
      window.NOWTHEME.choose(b.dataset.tone); markTone();
    });
    new MutationObserver(markTone).observe(document.documentElement, { attributes: true, attributeFilter: ['data-palette'] });
    markTone();
  }

  /* ═════════ 11. Đo lại khi nội dung CMS về muộn ═════════ */
  if (sc && 'ResizeObserver' in window) {
    var lastH = 0, rt = 0;
    new ResizeObserver(function () {
      var h = document.body.scrollHeight;
      if (Math.abs(h - lastH) < 2) return;
      lastH = h;
      clearTimeout(rt);
      rt = setTimeout(function () { sc.layout(); lastP = -1; paintPile(); }, 120);
    }).observe(document.body);
  }
})();

/* ── 15 · Nút về đầu trang (chờ trang dựng xong vì nút nằm cuối body) ── */
function initToTop() {
  var b = document.querySelector('.to-top'); if (!b) return;
  var RMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var tick = false;
  function paint() {
    tick = false;
    var y = window.scrollY, H = document.documentElement.scrollHeight - innerHeight;
    b.classList.toggle('is-on', y > innerHeight * 1.2);
    b.style.setProperty('--tp', H > 0 ? Math.min(1, y / H).toFixed(3) : 0);
  }
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(paint); } }, { passive: true });
  addEventListener('resize', paint); paint();
  b.addEventListener('click', function (e) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: RMq.matches ? 'auto' : 'smooth' });
    var h = document.getElementById('hero-title') || document.getElementById('hero');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initToTop); else initToTop();

/* ── 16 · Chữ sau lưng cặp đôi: CMS lưu tiêu đề theo từng dòng (<br>). Ở đây gộp các dòng thường thành một hàng,
      phần in nghiêng tự xuống hàng riêng → "Lưu giữ món quà" / "hiện tại". ── */
function initHeroWord() {
  var w = document.querySelector('.hb-line [data-cms="hero.headline"], .hx-word [data-cms="hero.headline"]'); if (!w) return;
  function norm() {
    var brs = w.querySelectorAll('br'); if (!brs.length) return;
    brs.forEach(function (b) { b.replaceWith(document.createTextNode(' ')); });
  }
  norm(); new MutationObserver(norm).observe(w, { childList: true });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initHeroWord); else initHeroWord();

/* ── 17 · Từng chi tiết: ảnh chồng ảnh. Mỗi cảnh giữ yên một nhịp, rồi cảnh sau kéo rèm từ dưới lên. ── */
function initAtelier() {
  var act = document.querySelector('#atelier .at-act'); if (!act) return;
  var slides = Array.prototype.slice.call(act.querySelectorAll('.at-slide')), n = slides.length; if (!n) return;
  var RMa = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cnt = act.querySelector('.at-count b'), stage = act.querySelector('.at-stage');
  var cl = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var io = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var last = -1, cur = -1;
  // nạp trước ảnh khi sắp tới
  if ('IntersectionObserver' in window) {
    var nb = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return; nb.disconnect();
      act.querySelectorAll('img').forEach(function (im) { im.loading = 'eager'; });
    }, { rootMargin: '150% 0px' }); nb.observe(act);
  }
  function paint() {
    var p = parseFloat(act.style.getPropertyValue('--sc-p')) || 0;
    if (p === last) return; last = p;
    var f = cl((p - .05) / .9) * (n - 1);          // 0 … n-1
    slides.forEach(function (s, i) {
      var t = cl(f - (i - 1));                        // 0 → 1 khi cảnh i được kéo lên
      if (i === 0) t = 1;
      var w = RMa ? (t > .5 ? 1 : 0) : cl((t - .18) / .64);   // giữ yên đầu/cuối mỗi nhịp
      var rc = RMa ? w : io(cl(w * 1.25)), rb = RMa ? w : io(cl(w * 1.25 - .25));
      s.style.setProperty('--rc', rc.toFixed(4));
      s.style.setProperty('--rb', rb.toFixed(4));
      s.style.setProperty('--lv', cl(f - i).toFixed(4));       // cảnh cũ trôi nhẹ lên khi bị phủ
      var d = Math.abs(f - i);
      s.style.setProperty('--to', (RMa ? (d < .5 ? 1 : 0) : cl(1 - d * 2.4)).toFixed(3));
    });
    var c = Math.min(n - 1, Math.round(f));
    if (c !== cur) { cur = c; if (cnt) cnt.textContent = (c < 9 ? '0' : '') + (c + 1); }
    stage.style.setProperty('--atp', (f / (n - 1)).toFixed(4));
  }
  var live = false, raf = 0;
  function loop() { paint(); raf = live ? requestAnimationFrame(loop) : 0; }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { live = en[0].isIntersecting; if (live && !raf) raf = requestAnimationFrame(loop); }, { rootMargin: '10% 0px' }).observe(act);
  } else { live = true; loop(); }
  paint();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAtelier); else initAtelier();

// Keep the last two image sequences off the critical loading path.
(function () {
  function show(section) {
    section.querySelectorAll('img[data-later]').forEach(function (img) {
      var deferredSource = img.parentElement && img.parentElement.querySelector('source[data-later-srcset]');
      var fallback = /(?:^|\/)assets\/now\/hero-wall-bg\.webp(?:[?#]|$)/.test(img.dataset.later || '');
      if (!img.hasAttribute('src')) {
        if (deferredSource && fallback && !img.dataset.laterSet) deferredSource.srcset = deferredSource.dataset.laterSrcset;
        if (img.dataset.laterSet) img.srcset=img.dataset.laterSet;
        img.src=img.dataset.later;
      }
      if (deferredSource) deferredSource.removeAttribute('data-later-srcset');
      img.removeAttribute('data-later');
      img.removeAttribute('data-later-set');
    });
  }
  var io = 'IntersectionObserver' in window && new IntersectionObserver(function(entries){
    entries.forEach(function(e){ if(e.isIntersecting){show(e.target);io.unobserve(e.target);} });
  },{rootMargin:'1800px 0px'});
  document.querySelectorAll('#atelier,#closing').forEach(function(section){
    if(io && !new URLSearchParams(location.search).has('sua')) io.observe(section);
    else show(section);
  });
})();
