const permanent = ['/', '/guide/', '/feedback/', '/chup-anh-pre-wedding', '/phong-su-cuoi', '/trang-diem-co-dau', '/vay-cuoi'];
export async function onRequestGet({env,request}) {
  try {
    const response = await env.ASSETS.fetch(new URL('/content/blog.json',request.url));
    if (!response.ok) throw Error();
    const {posts} = await response.json();
    const urls = new Set(permanent);
    for (const post of posts) {
      if (post.status==='published' && typeof post.slug==='string' && /^[a-z0-9_-]+$/i.test(post.slug)) urls.add('/blog/'+post.slug);
    }
    const body = Array.from(urls,path=>'  <url><loc>https://www.nowstudio.vn'+path+'</loc></url>').join('\n');
    return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+body+'\n</urlset>\n',{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public,max-age=300'}});
  } catch {
    return new Response('Temporarily unavailable',{status:503,headers:{'Retry-After':'300'}});
  }
}
