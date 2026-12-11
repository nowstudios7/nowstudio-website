/* Sửa chữ tĩnh trong index.html từ chế độ sửa (/sua).
   Mỗi khối chữ sửa được có data-ed="eN" (gắn bằng tools/tag-texts.py).
   Trình duyệt gửi { id, html }: html chỉ gồm chữ + thẻ nghiêng/đậm/xuống dòng/span,
   còn những phần không phải chữ (icon svg, ảnh) được gửi dưới dạng dấu ⟦0⟧, ⟦1⟧… và
   máy chủ ghép lại đúng bản gốc → không ai chèn được mã lạ vào trang. */

export const INLINE = new Set(['em', 'i', 'b', 'strong', 'span', 'small', 'cite', 'br', 'sup', 'sub', 'u', 'mark']);
const VOID = new Set(['br', 'img', 'input', 'hr', 'wbr', 'source', 'meta', 'link', 'area', 'col', 'embed', 'param', 'track']);
const ATTR_OK = new Set(['class', 'aria-hidden', 'lang']);
const MAX_HTML = 6000;

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

/* tìm thẻ đóng khớp với thẻ mở `name` bắt đầu tìm từ `from` */
function matchClose(src, name, from) {
  const re = new RegExp('<(\\/?)' + name + '\\b[^>]*?(\\/?)>', 'gi');
  re.lastIndex = from;
  let depth = 1, m;
  while ((m = re.exec(src))) {
    if (m[1]) { if (--depth === 0) return { start: m.index, end: re.lastIndex }; }
    else if (!m[2]) depth++;
  }
  return null;
}

/* các phần không phải chữ trong khối, theo thứ tự xuất hiện */
export function atomsOf(inner) {
  const out = [];
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)\b[^>]*?(\/?)>/g;
  let m;
  while ((m = re.exec(inner))) {
    if (!m[2] || m[1]) continue;
    const name = m[2].toLowerCase();
    if (INLINE.has(name)) continue;
    if (VOID.has(name) || m[3]) { out.push(m[0]); continue; }
    const c = matchClose(inner, name, re.lastIndex);
    if (!c) throw new Error('Khối chữ có thẻ ' + name + ' không đóng');
    out.push(inner.slice(m.index, c.end));
    re.lastIndex = c.end;
  }
  return out;
}

export function sanitize(html, atoms) {
  html = String(html == null ? '' : html);
  if (html.length > MAX_HTML) throw new Error('Đoạn chữ quá dài');
  const tags = [];
  let clean = html.replace(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^<>]*)>/g, (all, close, name, rest) => {
    name = name.toLowerCase();
    if (!INLINE.has(name)) throw new Error('Thẻ không được phép: ' + name);
    if (close) { tags.push('/' + name); return '</' + name + '>'; }
    let attrs = '';
    rest.replace(/([a-zA-Z-]+)\s*=\s*"([^"]*)"/g, (a, k, v) => {
      k = k.toLowerCase();
      if (ATTR_OK.has(k) && /^[\w\s-]*$/.test(v)) attrs += ' ' + k + '="' + esc(v) + '"';
      return '';
    });
    if (name !== 'br') tags.push(name);
    return '<' + name + attrs + '>';
  });
  const bare = clean.replace(/<\/?[a-z]+[^<>]*>/g, '');
  if (/[<>]/.test(bare)) throw new Error('Chữ chứa ký tự < > không hợp lệ');
  /* thẻ phải mở/đóng đúng cặp */
  const st = [];
  for (const t of tags) {
    if (t[0] !== '/') st.push(t);
    else if (st.pop() !== t.slice(1)) throw new Error('Thẻ mở/đóng không khớp');
  }
  if (st.length) throw new Error('Thẻ chưa đóng');
  clean = clean.replace(/⟦(\d+)⟧/g, (a, k) => {
    if (atoms[+k] == null) throw new Error('Thiếu phần tử gốc #' + k);
    return atoms[+k];
  });
  return clean;
}

/* áp các sửa đổi vào mã nguồn trang; trả về mã mới và danh sách id đã đổi */
export function applyEdits(src, edits) {
  const done = [];
  for (const e of edits) {
    const id = String(e && e.id || '');
    if (!/^e\d{1,4}$/.test(id)) throw new Error('Mã khối chữ không hợp lệ: ' + id);
    const at = src.indexOf('data-ed="' + id + '"');
    if (at < 0) throw new Error('Không tìm thấy khối chữ ' + id + ' (trang đã đổi?)');
    if (src.indexOf('data-ed="' + id + '"', at + 1) > -1) throw new Error('Khối chữ ' + id + ' bị trùng');
    const open = src.lastIndexOf('<', at);
    const name = /^<([a-zA-Z][\w-]*)/.exec(src.slice(open))[1].toLowerCase();
    const openEnd = src.indexOf('>', at) + 1;
    const c = matchClose(src, name, openEnd);
    if (!c) throw new Error('Khối chữ ' + id + ' không có thẻ đóng');
    const inner = src.slice(openEnd, c.start);
    const next = sanitize(e.html, atomsOf(inner));
    if (!next.replace(/<[^>]*>/g, '').trim()) throw new Error('Khối chữ ' + id + ' không được để trống');
    if (next !== inner) { src = src.slice(0, openEnd) + next + src.slice(c.start); done.push(id); }
  }
  return { src, done };
}
