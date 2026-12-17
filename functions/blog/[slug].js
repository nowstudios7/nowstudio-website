/* /blog/<địa-chỉ> — dựng trang bài viết từ content/blog.json (bài làm bằng trình viết blog).
   Trên Cloudflare, hàm này chạy TRƯỚC file tĩnh, nên địa chỉ nào không phải bài mới
   (bài cũ blog/*.html, blog/index.html, ảnh…) đều được trả lại cho file tĩnh qua next(). */
import { postPage } from '../../js/blog-render.js';

export async function onRequestGet(context) {
  const { env, request, params, next } = context;
  const slug = String(params.slug || '').replace(/\.html$/, '');
  const origin = 'https://www.nowstudio.vn';
  let posts = [];
  try {
    const r = await env.ASSETS.fetch(new URL('/content/blog.json', request.url));
    if (r.ok) posts = (await r.json()).posts || [];
  } catch (e) { /* không đọc được thì coi như chưa có bài */ }
  const live = posts.filter((p) => p.status === 'published');
  const post = live.find((p) => p.slug === slug && !p.legacy);
  if (slug === 'ngay-cuoi-me-cai-quai-giay-cho-con') {
    const replacement = live.find(p => p.slug === 'ngay-cuoi-cu-nhin-nhau-la-cuoi' && !p.legacy);
    if (replacement) return Response.redirect(new URL('/blog/' + replacement.slug, origin), 301);
  }
  if (!post) return next();
  const related = live.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return new Response(postPage(post, { origin, related }), {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60' }
  });
}
