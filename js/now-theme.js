/* NOW·STUDIO · chọn tông màu cho toàn site.
   Đặt trong <head> của MỌI trang (trước khi trang hiện ra) để không bị nháy màu:
     <script src="js/now-theme.js"></script>   (trang con: ../js/now-theme.js)
   Thứ tự ưu tiên:
     1. ?palette=… trên địa chỉ (chỉ để xem thử nhanh, không lưu)
     2. Xem trước trong CMS (?cms=preview): nháp localStorage 'nowcms.theme.draft' + tin nhắn từ admin/theme.html
     3. content/theme.json (bản đã Publish). Lần sau mở trang dùng ngay bản đã nhớ, rồi kiểm tra lại file.
   Màu khai báo ở sections/now-theme.css. */
(function () {
  'use strict';
  var PALETTES = {
    toi:  { name: 'Phòng tối',        dark: '#0F0E0D', accent: '#E0614A' },
    rung: { name: 'Rừng & hổ phách',  dark: '#0E1714', accent: '#E3A54B' },
    navy: { name: 'Mực navy',         dark: '#0C1423', accent: '#7D97FF' },
    gach: { name: 'Ô liu & gạch',     dark: '#1F231A', accent: '#DD7A57' }
  };
  var DEFAULT = 'toi', MEMO = 'now.theme.live', DRAFT = 'nowcms.theme.draft', PICK = 'now.theme.pick';   /* PICK: màu khách tự chọn bằng nút đổi màu, ưu tiên hơn bản CMS */
  var root = document.documentElement;
  var me = document.currentScript && document.currentScript.getAttribute('src') || 'js/now-theme.js';
  var BASE = me.replace(/js\/now-theme\.js.*$/, '');
  var q = new URLSearchParams(location.search);
  var PREVIEW = q.get('cms') === 'preview';

  function valid(id) { return Object.prototype.hasOwnProperty.call(PALETTES, id); }
  function fieldsOf(j) { return j && (j.fields || j) || {}; }
  function apply(id) {
    if (!valid(id)) id = DEFAULT;
    root.setAttribute('data-palette', id);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', PALETTES[id].dark);
    return id;
  }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  var forced = q.get('palette');
  if (forced && valid(forced)) { apply(forced); }
  else if (PREVIEW) {
    var d = null; try { d = fieldsOf(JSON.parse(read(DRAFT))).palette; } catch (e) {}
    apply(d || read(MEMO) || DEFAULT);
    if (!d) load(false);
  } else {
    var picked = read(PICK);
    apply(valid(picked) ? picked : (read(MEMO) || DEFAULT));
    load(true);
  }

  function load(remember) {
    fetch(BASE + 'content/theme.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var id = fieldsOf(j).palette;
        if (!valid(id)) return;
        if (remember) write(MEMO, id);
        if (remember && valid(read(PICK))) return;   /* khách đã tự chọn màu: giữ lựa chọn của khách */
        apply(id);
      })
      .catch(function () {});
  }

  /* admin/theme.html gửi bản nháp sang khung xem trước */
  addEventListener('message', function (e) {
    if (!PREVIEW || !e.data || e.data.type !== 'nowcms:draft' || e.data.section !== 'theme') return;
    var id = fieldsOf(e.data.data).palette;
    if (valid(id)) apply(id);
  });

  function choose(id) {
    if (!valid(id)) return;
    apply(id); write(PICK, id);
    try { root.dispatchEvent(new CustomEvent('nowtheme', { detail: id })); } catch (e) {}
  }
  window.NOWTHEME = { palettes: PALETTES, apply: apply, valid: valid, choose: choose, current: function () { return root.getAttribute('data-palette'); } };
})();
