/* Đo nhanh "đường truyền + máy" của người xem để trang tự chọn ảnh vừa đủ và bớt hiệu ứng nặng.
   html[data-net] = fast (mạng mạnh, máy khoẻ: ảnh nét đủ cỡ) | mid (điện thoại thường: ảnh vừa màn hình) | slow (3G, tiết kiệm dữ liệu, máy yếu: ảnh nhẹ, tắt hiệu ứng nặng).
   NOWNET.cap(w): đổi chiều rộng ảnh muốn xin thành chiều rộng hợp lý cho người này. NOWNET.q: chất lượng nén cho ảnh tải từ Cloudinary. */
(function () {
  var de = document.documentElement, c = navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
  var small = Math.min(screen.width || innerWidth, innerWidth) <= 860;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);   // trên 2x mắt thường không phân biệt, chỉ tốn byte
  var N = { tier: 'fast', q: 'q_auto', cap: function (w) { return w; } };
  function tier() {
    var slow = false, mid = false;
    if (c) {
      var t = c.effectiveType || '';
      if (c.saveData || /(^|-)2g$|3g/.test(t) || (c.downlink && c.downlink < 1.6) || (c.rtt && c.rtt > 700)) slow = true;
      else if (t === '4g' && c.downlink && c.downlink < 6) mid = true;
    }
    if (navigator.deviceMemory && navigator.deviceMemory <= 2) slow = true;
    else if ((navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4 && small)) mid = true;
    if (small && !slow) mid = true;   // iPhone không cho biết đường truyền: coi như vừa
    return slow ? 'slow' : mid ? 'mid' : 'fast';
  }
  function apply() {
    var t = tier(); N.tier = t; de.setAttribute('data-net', t);
    var vw = Math.max(320, innerWidth);
    var maxW = t === 'slow' ? Math.ceil(vw * 1.0 / 100) * 100 : t === 'mid' ? Math.ceil(vw * dpr / 100) * 100 : 2000;
    N.q = t === 'slow' ? 'q_auto:eco' : 'q_auto';
    N.cap = function (w) { return Math.max(400, Math.min(w, small ? maxW : (t === 'slow' ? 1000 : w))); };
  }
  apply();
  if (c && c.addEventListener) c.addEventListener('change', apply);
  window.NOWNET = N;
})();
