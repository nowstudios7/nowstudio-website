/* /api/publish — nhận nội dung JSON đã sửa trong CMS, commit thẳng lên GitHub.
   Chỉ chấp nhận các file content/*.json mà CMS thật sự quản lý.

   Contract (widget js/nowcms-publish.js):
     POST { files: [{ path, json }], message }   -> nhiều file, MỘT commit
     POST { path, content, message }             -> dạng cũ, vẫn hỗ trợ
     POST { files, images: [{ path, b64 }], html: [{ id, html }], message } -> chế độ sửa trực tiếp (/sua):
          ảnh đã nén ở trình duyệt + JSON + chữ tĩnh của trang chủ đi chung MỘT commit (một lần build).
          html: sửa khối chữ data-ed="eN" trong index.html, máy chủ lọc thẻ (functions/_lib/htmledit.js).
   Trả về:
     { ok:true, status:'nochange' }
     { ok:true, status:'published', sha, shortSha, url, branch, message, committedAt, files:[path] }
     { ok:false, code, error } */
import { verifySession } from '../_lib/auth.js';
import { commitFiles, getFile, getText } from '../_lib/github.js';
import { applyEdits } from '../_lib/htmledit.js';

const ALLOWED_PATHS = new Set([
  'content/hero.json',
  'content/gallery.json',
  'content/guide.json',
  'content/services.json',
  'content/feedback-proofs.json',
  'content/social.json',
  'content/theme.json',
  'content/page.json',
  'content/blog.json'
]);
/* Ảnh từ chế độ sửa: media/photos/<tên>.webp (2000px) và các cỡ -500/-900/-1400;
   ảnh feedback: media/feedback/<tên>.webp và bản nhỏ -640. Không ghi đè ảnh đã có.
   Giới hạn theo gói Cloudflare miễn phí (50 lượt gọi GitHub mỗi lần): tối đa 8 ảnh × 4 cỡ mỗi lần đăng. */
const IMG_PATH_OK = /^media\/(photos|feedback|blog)\/[a-z0-9][a-z0-9-]{2,80}(-500|-640|-900|-1400)?\.(webp|jpg)$/;
const IMG_MASTER = /^media\/(photos|feedback|blog)\/[a-z0-9][a-z0-9-]{2,80}\.(webp|jpg)$/;
const IMG_SIZED = /-(500|640|900|1400)\.(webp|jpg)$/;
const MAX_HTML_EDITS = 120;
const B64_OK = /^[A-Za-z0-9+/]+={0,2}$/;
const SIG = { webp: 'UklGR', jpg: '/9j/' };
const MAX_IMAGES = 32;
const MAX_IMAGE = Math.ceil(4 * 1024 * 1024 * 4 / 3);    // ~4 MB mỗi file sau giải mã
const MAX_IMAGE_TOTAL = Math.ceil(30 * 1024 * 1024 * 4 / 3);
const REQUIRED_ENV = ['GITHUB_OWNER', 'GITHUB_REPO', 'GITHUB_BRANCH', 'GITHUB_TOKEN'];

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });
}

function normPath(p) {
  return String(p == null ? '' : p).trim().replace(/^\/+/, '');
}

function toContentString(raw) {
  let value = raw;
  if (typeof value === 'string') {
    try { value = JSON.parse(value); } catch (e) { throw new Error('Nội dung không phải JSON hợp lệ'); }
  }
  if (value == null || typeof value !== 'object') throw new Error('Nội dung phải là một object JSON');
  return JSON.stringify(value, null, 2) + '\n';
}

export async function onRequestPost(context) {
  const { env, request } = context;

  const authed = await verifySession(request, env.SESSION_SECRET);
  if (!authed) return json({ ok: false, code: 'unauthorized', error: 'Chưa đăng nhập hoặc phiên đã hết hạn' }, 401);

  let body;
  try { body = await request.json(); } catch (e) { return json({ ok: false, code: 'payload', error: 'Payload không hợp lệ' }, 400); }

  let incoming = Array.isArray(body && body.files) ? body.files : null;
  if (!incoming && body && body.path) incoming = [{ path: body.path, json: body.content }];
  const imgIn = Array.isArray(body && body.images) ? body.images : [];
  if (!incoming) incoming = [];
  const htmlIn = Array.isArray(body && body.html) ? body.html : [];
  if (htmlIn.length > MAX_HTML_EDITS) return json({ ok: false, code: 'payload', error: 'Quá nhiều khối chữ trong một lần đăng' }, 400);
  if (!incoming.length && !imgIn.length && !htmlIn.length) return json({ ok: false, code: 'payload', error: 'Không có file nào để publish' }, 400);
  if (imgIn.length > MAX_IMAGES) return json({ ok: false, code: 'payload', error: `Tối đa ${MAX_IMAGES / 4} ảnh mỗi lần đăng` }, 400);
  const images = [];
  let imgTotal = 0;
  for (const f of imgIn) {
    const path = normPath(f && f.path);
    if (!IMG_PATH_OK.test(path)) return json({ ok: false, code: 'path', error: `Đường dẫn ảnh không được phép: ${path || '(trống)'}` }, 403);
    const b64 = typeof (f && f.b64) === 'string' ? f.b64.replace(/\s/g, '') : '';
    const ext = path.split('.').pop();
    if (!b64 || !B64_OK.test(b64) || !b64.startsWith(SIG[ext])) return json({ ok: false, code: 'payload', error: `Dữ liệu ảnh không hợp lệ: ${path}` }, 400);
    if (b64.length > MAX_IMAGE) return json({ ok: false, code: 'too_large', error: `Ảnh vượt 4 MB sau khi nén: ${path}` }, 413);
    imgTotal += b64.length;
    if (imgTotal > MAX_IMAGE_TOTAL) return json({ ok: false, code: 'too_large', error: 'Tổng dung lượng ảnh một lần đăng quá lớn' }, 413);
    images.push({ path, b64 });
  }
  if (incoming.length > ALLOWED_PATHS.size) return json({ ok: false, code: 'payload', error: 'Quá nhiều file trong một request' }, 400);

  const files = [];
  const seen = new Set();
  for (const item of incoming) {
    const path = normPath(item && item.path);
    if (!ALLOWED_PATHS.has(path)) return json({ ok: false, code: 'path', error: `Đường dẫn file không được phép: ${path || '(trống)'}` }, 403);
    if (seen.has(path)) return json({ ok: false, code: 'path', error: `File bị lặp trong request: ${path}` }, 400);
    seen.add(path);
    const raw = item && (item.json !== undefined ? item.json : item.content);
    if (raw == null) return json({ ok: false, code: 'payload', error: `Thiếu nội dung cho ${path}` }, 400);
    let content;
    try { content = toContentString(raw); } catch (e) { return json({ ok: false, code: 'payload', error: `${path}: ${e.message}` }, 400); }
    files.push({ path, content });
  }
  if (htmlIn.length && seen.has('index.html')) return json({ ok: false, code: 'path', error: 'index.html bị lặp' }, 400);

  const missing = REQUIRED_ENV.filter((k) => !env[k]);
  if (missing.length) return json({ ok: false, code: 'config', error: `Server chưa cấu hình ${missing.join('/')}` }, 424);

  const message = (body.message && String(body.message).slice(0, 200)) ||
    `CMS publish: cap nhat ${files.map((f) => f.path).concat(images.length ? [images.length + ' file anh'] : []).join(', ')}`;

  try {
    if (htmlIn.length) {
      let r;
      try { r = applyEdits(await getText(env, 'index.html'), htmlIn); }
      catch (e) { return json({ ok: false, code: 'html', error: String(e.message || e) }, 400); }
      if (r.done.length) files.push({ path: 'index.html', content: r.src });
    }
    for (const im of images) {
      if (IMG_MASTER.test(im.path) && !IMG_SIZED.test(im.path) && (await getFile(env, im.path)).sha) return json({ ok: false, code: 'exists', error: `Ảnh đã tồn tại: ${im.path}` }, 409);
    }
    const result = await commitFiles(env, files.concat(images), message);
    if (result.nochange) return json({ ok: true, status: 'nochange', branch: result.branch, files: [] });
    return json({
      ok: true,
      status: 'published',
      sha: result.sha,
      shortSha: String(result.sha).slice(0, 7),
      url: result.url,
      branch: result.branch,
      message,
      committedAt: result.committedAt,
      files: files.map((f) => f.path),
      images: images.map((f) => f.path)
    });
  } catch (e) {
    // 424 chứ không phải 5xx: Cloudflare thay body 5xx bằng trang lỗi HTML,
    // khiến frontend không đọc được JSON và chỉ báo "dữ liệu không đọc được".
    return json({ ok: false, code: 'github', error: String((e && e.message) || e) }, 424);
  }
}
