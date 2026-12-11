/* NOW·STUDIO · hiệu ứng riêng của trang chủ.
   - Mở đầu (hero): ảnh lớn "hiện hình" khi đổi ảnh; giữ goSlide / initHeroSlider (CMS gọi 2 hàm này).
     Ảnh lệch chiều màn hình được hiện trọn khung trên nền mờ của chính nó (không cắt mặt).
   - Những khoảnh khắc (#featured): mỗi lần cuộn, một tấm ảnh in được đặt xuống bàn, giữ khung gốc.
   - Ba cột ảnh câu chuyện trôi ở ba độ sâu.
   - Tên chương ở lề trái, menu điện thoại, form, nút Zalo nổi.
   Tông màu: js/now-theme.js. Bộ máy cuộn: js/scrollcraft.js (không sửa). */
(function () {
  'use strict';

  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  /* Ảnh Cloudinary: xin bản vừa đủ to thay vì ảnh gốc 5000px */
  function cloudSized(url, w) {
    if (!url || url.indexOf('res.cloudinary.com') < 0 || url.indexOf('/upload/') < 0) return url;
    if (/\/upload\/w_\d+/.test(url)) return url.replace(/\/upload\/w_\d+[^/]*\//, '/upload/w_' + w + ',q_auto,f_auto/');
    return url.replace('/upload/', '/upload/w_' + w + ',q_auto,f_auto/');
  }

  /* ═════════ 1. Mở đầu: slideshow ảnh lớn ═════════ */
  var slideIdx = 0, heroTimer = null;
  function heroSlides() { return $$('#hero-slider .slide'); }
  function heroDots() { return $$('#hero-slider .sdot'); }
  function develop(s) {
    if (RM || !s) return;
    s.classList.add('is-developing');
    void s.offsetWidth;                       // ghi nhận trạng thái "ửng đỏ" trước khi cho trong dần
    requestAnimationFrame(function () { s.classList.remove('is-developing'); });
  }
  function goSlide(n) {
    var slides = heroSlides(), dots = heroDots();
    if (!slides.length) return;
    slideIdx = (n + slides.length) % slides.length;
    slides.forEach(function (s, i) { s.classList.toggle('active', i === slideIdx); });
    dots.forEach(function (d, i) { d.classList.toggle('active', i === slideIdx); });
    develop(slides[slideIdx]);
  }
  /* ảnh lệch chiều màn hình → hiện trọn khung (is-fit) trên nền mờ */
  function fitSlides() {
    var landView = innerWidth > innerHeight * 1.05;
    heroSlides().forEach(function (s) {
      var img = s.querySelector('img'); if (!img) return;
      var w = +img.getAttribute('width') || img.naturalWidth, h = +img.getAttribute('height') || img.naturalHeight;
      if (!w || !h) return;
      var landImg = w > h * 1.05;
      s.classList.toggle('is-fit', landImg !== landView);
    });
  }
  function initHeroSlider() {
    var slides = heroSlides();
    slides.forEach(function (s) {
      var img = s.querySelector('img');
      if (!img) return;
      var src = img.getAttribute('src');
      var small = cloudSized(src, 2000);
      if (small && small !== src) img.setAttribute('src', small);
      img.setAttribute('decoding', 'async');
      if (!s.querySelector('.slide-bg')) {
        var bg = document.createElement('div');
        bg.className = 'slide-bg';
        bg.setAttribute('aria-hidden', 'true');
        bg.style.backgroundImage = 'url("' + cloudSized(src, 480).replace(/"/g, '%22') + '")';
        s.insertBefore(bg, img);
      }
      if (!img.complete) img.addEventListener('load', fitSlides, { once: true });
    });
    fitSlides();
    slideIdx = 0;
    slides.forEach(function (s, i) { s.classList.toggle('active', i === 0); });
    heroDots().forEach(function (d, i) { d.classList.toggle('active', i === 0); });
    if (heroTimer) clearInterval(heroTimer);
    if (slides.length > 1) heroTimer = setInterval(function () {
      if (document.hidden) return;
      goSlide(slideIdx + 1);
    }, RM ? 8000 : 6000);
  }
  window.goSlide = goSlide;
  window.initHeroSlider = initHeroSlider;
  initHeroSlider();
  addEventListener('resize', fitSlides, { passive: true });

  /* tấm ảnh in nghiêng nhẹ theo chuột khi đã thu nhỏ (chỉ chuột thật) */
  var hero = $('#hero');
  if (hero && FINE && !RM) {
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    hero.addEventListener('pointermove', function (e) {
      tx = (e.clientX / innerWidth - .5) * 2; ty = (e.clientY / innerHeight - .5) * 2;
      if (!raf) raf = requestAnimationFrame(step);
    });
    hero.addEventListener('pointerleave', function () { tx = ty = 0; if (!raf) raf = requestAnimationFrame(step); });
    function step() {
      cx += (tx - cx) * .08; cy += (ty - cy) * .08;
      hero.style.setProperty('--mx', cx.toFixed(3)); hero.style.setProperty('--my', cy.toFixed(3));
      raf = (Math.abs(tx - cx) > .002 || Math.abs(ty - cy) > .002) ? requestAnimationFrame(step) : 0;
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

  /* Form: giống bản cũ, chỉ báo đã gửi trên màn hình (chưa có nơi nhận thật). */
  window.handleSubmit = function (e) {
    e.preventDefault();
    var btn = e.target.querySelector('.btn-submit');
    btn.textContent = 'Đã gửi! ✓';
    btn.style.background = '#4d7a55';
    setTimeout(function () { btn.textContent = 'Gửi Yêu Cầu'; btn.style.background = ''; }, 3000);
  };

  /* ═════════ 3. Tên chương ở lề trái ═════════ */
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

  /* ═════════ 4. Bộ máy cuộn ═════════ */
  var sc = window.ScrollCraft ? window.ScrollCraft.mount(document.body) : null;

  /* ═════════ 5. Những khoảnh khắc: đặt từng tấm ảnh in xuống bàn ═════════ */
  var fs = $('#featured'), grid = fs && $('.f-grid', fs);
  var figs = [], plLive = false, plRaf = 0, lastP = -1;
  var ROT = [-3.2, 2.6, -1.4, 3.8, -2.4, 1.6, -3.8, 2.9, -1.1, 3.3, -2.8, 1.2];
  var FROM = [[0, 80], [70, 14], [-60, 46], [40, 76], [-74, 10], [16, 84], [76, 40], [-40, 78], [60, -30], [-70, -20]];

  function collectFigs() {
    figs = grid ? $$('.g-fig', grid) : [];
    figs.forEach(function (f, i) {
      var im = $('img', f);
      if (im && im.loading === 'lazy') im.loading = 'eager';
      /* sizes nhỏ làm ảnh tự co lại (ảnh có srcset lấy kích thước theo sizes): xin bản to, CSS tự giới hạn khung */
      if (im) im.sizes = '(max-width: 860px) 100vw, 70vw';
      var fr = FROM[i % FROM.length];
      f.style.setProperty('--rot', ROT[i % ROT.length] + 'deg');
      f.style.setProperty('--fx', fr[0] + 'vw');
      f.style.setProperty('--fy', fr[1] + 'vh');
      f.style.setProperty('--z', String(i + 1));
    });
    lastP = -1;
    paintPile();
  }
  function readP(el) { return parseFloat(el.style.getPropertyValue('--sc-p')) || 0; }
  function paintPile() {
    if (!fs || !figs.length) return;
    var p = readP(fs);
    if (p === lastP) return;
    lastP = p;
    var n = figs.length, last = .86;
    var t = figs.map(function (f, i) {
      if (i === 0) return 1;                                   // tấm đầu tiên đã nằm sẵn trên bàn
      var a = (i - 1) / Math.max(n - 1, 1) * last, b = i / Math.max(n - 1, 1) * last;
      return easeOut(clamp01((p - a) / (b - a)));
    });
    figs.forEach(function (f, i) {
      var d = 0;
      for (var j = i + 1; j < n; j++) d += t[j];
      f.style.setProperty('--t', t[i].toFixed(4));
      f.style.setProperty('--d', d.toFixed(3));
      f.toggleAttribute('inert', t[i] < .5 || d > 0.5);       // chỉ tấm trên cùng bấm được (mở ảnh lớn)
    });
  }
  function plLoop() { paintPile(); plRaf = plLive ? requestAnimationFrame(plLoop) : 0; }
  if (fs && grid) {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        plLive = en[0].isIntersecting;
        if (plLive && !plRaf) plRaf = requestAnimationFrame(plLoop);
      }, { rootMargin: '20% 0px' }).observe(fs);
    } else { plLive = true; plLoop(); }
    new MutationObserver(function () { requestAnimationFrame(collectFigs); }).observe(grid, { childList: true });
    collectFigs();
  }

  /* ═════════ 6. Câu chuyện: ba cột ở ba độ sâu ═════════ */
  var ed = $('#editorial');
  if (ed && !RM) {
    var edTick = false;
    var paintEd = function () {
      edTick = false;
      var r = ed.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) return;
      ed.style.setProperty('--ed-p', clamp01((innerHeight - r.top) / (innerHeight + r.height)).toFixed(4));
    };
    addEventListener('scroll', function () { if (!edTick) { edTick = true; requestAnimationFrame(paintEd); } }, { passive: true });
    paintEd();
  }

  /* ═════════ 7. Nút Zalo nổi: hiện sau phần mở đầu, ẩn khi đang ở khu vực Zalo ═════════ */
  var zf = $('.zl-float'), zs = $('#zalo');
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

  /* ═════════ 8. Đo lại khi nội dung CMS về muộn ═════════ */
  if (sc && 'ResizeObserver' in window) {
    var lastH = 0, t = 0;
    new ResizeObserver(function () {
      var h = document.body.scrollHeight;
      if (Math.abs(h - lastH) < 2) return;
      lastH = h;
      clearTimeout(t);
      t = setTimeout(function () { sc.layout(); lastP = -1; paintPile(); }, 120);
    }).observe(document.body);
  }
})();
