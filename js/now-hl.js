/* Nét bút dạ (mark.hl): chỉ "quẹt" ra khi chữ đã hiện rõ trên màn hình.
   Có tính tới chữ nằm trong khu cuộn ghim (mờ dần hiện ra) nên không nhìn opacity thì nét tô chạy trước chữ. */
(function () {
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var list = [], raf = 0;
  function seen(el) {
    var r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight * 0.92 || r.width < 2) return false;
    for (var e = el, k = 0; e && k < 8; e = e.parentElement, k++) if (+getComputedStyle(e).opacity < 0.7) return false;
    return true;
  }
  function scan() {
    raf = 0;
    list = list.filter(function (m) {
      if (!m.isConnected) return false;
      if (RM || window.NOWEDIT_ON || seen(m)) { m.classList.add('on'); return false; }
      return true;
    });
    if (list.length) raf = requestAnimationFrame(function () { setTimeout(scan, 120); });   // vài nét thôi, quét thưa là đủ
  }
  function collect() {
    document.querySelectorAll('mark.hl:not(.on)').forEach(function (m) { if (list.indexOf(m) < 0) list.push(m); });
    if (!raf && list.length) raf = requestAnimationFrame(scan);
  }
  collect();
  new MutationObserver(function () { clearTimeout(collect.t); collect.t = setTimeout(collect, 80); }).observe(document.body, { childList: true, subtree: true });
  addEventListener('scroll', function () { if (list.length && !raf) raf = requestAnimationFrame(scan); }, { passive: true });
})();
