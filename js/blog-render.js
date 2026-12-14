/* NOW·STUDIO — Blog: dựng bài viết từ dữ liệu.
   Dùng chung cho trình viết bài (xem trước) và máy chủ (trang thật /blog/<địa-chỉ>), nên xem trước = đúng như web. */

/* chuyên mục Wedding Guide (GUIDE_CATS hiện trong trình viết) + tên cũ để bài cũ vẫn đọc được */
export const GUIDE_CATS = { 'pre-wedding': 'Pre-Wedding', 'wedding-day': 'Ngày cưới', photography: 'Nhiếp ảnh', makeup: 'Makeup', dress: 'Váy cưới', budget: 'Ngân sách', planning: 'Lên kế hoạch' };
export const CATS = Object.assign({ tips: 'Lên kế hoạch', beauty: 'Makeup', stories: 'Câu chuyện' }, GUIDE_CATS);

export function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* chữ trong đoạn: **đậm**, *nghiêng*, ==nổi bật==, [chữ](liên kết) */
export function inline(s) {
  let t = esc(s);
  t = t.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g, '<a href="$2">$1</a>');
  t = t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/(^|[^*])\*(?!\s)([^*]+?)\*(?!\*)/g, '$1<em>$2</em>');
  t = t.replace(/==(.+?)==/g, '<mark class="hl">$1</mark>');
  return t.replace(/\n/g, '<br>');
}

export function slugify(s) {
  return String(s || '').toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/, '');
}

export function fmtDate(d) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || '');
  return m ? `${+m[3]} tháng ${+m[2]}, ${m[1]}` : '';
}

export function plain(b) {
  return [b.x, b.title, (b.items || []).join(' ')].filter(Boolean).join(' ').replace(/[*=\[\]()]/g, '');
}

export function readMinutes(blocks) {
  const words = (blocks || []).map(plain).join(' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function excerptOf(blocks) {
  const b = (blocks || []).find((x) => x.t === 'p') || (blocks || []).find((x) => x.t === 'lead');
  const t = b ? plain(b).replace(/\s+/g, ' ').trim() : '';
  return t.length > 170 ? t.slice(0, 167).replace(/\s+\S*$/, '') + '…' : t;
}

/* ảnh tải lên từ trang viết bài có thêm bản nhỏ: ten.webp (tối đa 2000px) + ten-900.webp, ten-1400.webp.
   sz = các bản nhỏ đã có, w = bề ngang bản lớn. Ảnh cũ không có sz thì giữ nguyên một ảnh. */
export const IMG_SIZES = [900, 1400];
export const sizedPath = (src, w) => String(src).replace(/\.(webp|jpg)$/, '-' + w + '.$1');
const isAbsUrl = (x) => /^(https?:|blob:|data:)/.test(x) || /^\/\//.test(x);
function srcsetAttr(src, sz, w, R, sizes) {
  if (!Array.isArray(sz) || !sz.length || isAbsUrl(src)) return '';
  const set = sz.map((n) => `${R(sizedPath(src, n))} ${n}w`).concat(`${R(src)} ${w || 2000}w`).join(', ');
  return ` srcset="${esc(set)}" sizes="${sizes}"`;
}
/* bản vừa đủ cho ảnh nhỏ (thẻ bài, bài liên quan) */
export function smallSrc(src, sz, want) {
  if (!Array.isArray(sz) || isAbsUrl(src)) return src;
  const n = sz.filter((x) => x >= (want || 900)).sort((a, b) => a - b)[0];
  return n ? sizedPath(src, n) : src;
}

export function blocksHtml(blocks, resolve) {
  const R = resolve || ((x) => (/^(https?:)?\/\//.test(x) || x[0] === '/' ? x : '/' + x));
  return (blocks || []).map((b) => {
    switch (b.t) {
      case 'lead': return `<p class="lead">${inline(b.x)}</p>`;
      case 'h2': return `<h2>${inline(b.x)}</h2>`;
      case 'h3': return `<h3>${inline(b.x)}</h3>`;
      case 'ul': return `<ul>${(b.items || []).filter(Boolean).map((i) => `<li>${inline(i)}</li>`).join('')}</ul>`;
      case 'quote': return `<blockquote class="pull">${inline(b.x)}</blockquote>`;
      case 'tip': return `<div class="tip-box">${b.title ? `<strong>${inline(b.title)}</strong>` : ''}<p>${inline(b.x)}</p></div>`;
      case 'img': return b.src ? `<figure class="post-fig${b.r && b.r < 0.9 ? ' tall' : ''}${b.bw === true ? ' is-monochrome' : ''}"><img src="${esc(R(b.src))}"${srcsetAttr(b.src, b.sz, b.w, R, b.r && b.r < 0.9 ? '(max-width: 760px) 80vw, 440px' : '(max-width: 760px) 100vw, 940px')} alt="${esc(b.alt || b.cap || '')}" loading="lazy" decoding="async">${b.cap ? `<figcaption>${inline(b.cap)}</figcaption>` : ''}</figure>` : '';
      default: return b.x ? `<p>${inline(b.x)}</p>` : '';
    }
  }).join('\n');
}

const ARROW = '<svg width="12" height="8" viewBox="0 0 12 8" fill="none"><path d="M1 4h10M7 1l4 3-4 3" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function postUrl(p) { return p.url && p.url !== p.slug + '.html' ? p.url : '/blog/' + p.slug; }

/* trang bài hoàn chỉnh. opts: { resolve(src), related:[post], origin } */
export function postPage(post, opts) {
  opts = opts || {};
  const R = opts.resolve || ((x) => (/^(https?:)?\/\//.test(x) || x[0] === '/' ? x : '/' + x));
  const origin = opts.origin || 'https://www.nowstudio.vn';
  const cat = CATS[post.cat] || 'Wedding Guide';
  const mins = post.readMin || readMinutes(post.blocks);
  const desc = post.excerpt || excerptOf(post.blocks);
  const cover = post.cover ? R(post.cover) : '';
  const abs = (u) => (/^https?:|^blob:|^data:/.test(u) ? u : origin + (u[0] === '/' ? '' : '/') + u);
  const rel = (opts.related || []).filter((p) => p.slug !== post.slug).slice(0, 3);
  const ld = {
    '@context': 'https://schema.org', '@type': 'Article', headline: post.title, description: desc,
    datePublished: post.date, author: { '@type': 'Organization', name: post.author || 'NOW Studio' },
    publisher: { '@type': 'Organization', name: 'NOW Studio' },
    mainEntityOfPage: origin + '/blog/' + post.slug
  };
  if (cover) ld.image = abs(cover);
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(post.title)} | NOW Wedding Guide</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(origin + '/blog/' + post.slug)}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(post.title)}">
<meta property="og:description" content="${esc(desc)}">
${cover ? `<meta property="og:image" content="${esc(abs(cover))}">` : ''}
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400;1,500&family=DM+Sans:wght@300;400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/sections/blog-post.css">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<header>
  <a href="/" class="logo" aria-label="Về trang chủ NOW Studio">NOW<span>·</span>STUDIO</a>
  <nav>
    <a href="/#featured">Tác phẩm</a>
    <a href="/#services">Dịch vụ</a>
    <a href="/guide/">Wedding Guide</a>
    <a href="/#contact" class="nav-cta">Đặt Lịch</a>
  </nav>
</header>
<div class="post-hero">
  <div class="breadcrumb"><a href="/guide/">Wedding Guide</a><span>/</span><span>${esc(cat)}</span></div>
  <div class="post-cat">${esc(cat)}</div>
  <h1 class="post-title">${esc(post.title || 'Chưa có tiêu đề')}</h1>
  <div class="post-meta">
    <span>${esc(fmtDate(post.date))}</span><div class="post-meta-divider"></div>
    <span>${mins} phút đọc</span><div class="post-meta-divider"></div>
    <span>${esc(post.author || 'NOW Studio')}</span>
  </div>
</div>
${cover ? `<div class="post-cover"><div class="cover-img"><img src="${esc(cover)}"${srcsetAttr(post.cover, post.coverSz, post.coverW, R, '(max-width: 1100px) 100vw, 1100px')} alt="${esc(post.title)}" fetchpriority="high"></div></div>` : '<div style="height:24px"></div>'}
<article class="post-body">
${blocksHtml(post.blocks, R)}
<p>Tìm hiểu thêm về <a href="/chup-anh-pre-wedding">chụp Pre-Wedding</a> và <a href="/phong-su-cuoi">phóng sự cưới</a> tại NOW.</p>
</article>
<div class="post-cta"><div>
  <b>Lưu giữ món quà của hiện tại</b>
  <p>Hai bạn đang nghĩ đến bộ ảnh cưới? Nhắn NOW Studio, tụi mình tư vấn thoải mái, không áp lực.</p>
  <a href="/#contact">Đặt lịch tư vấn</a>
</div></div>
<div class="post-author">
  <div class="author-avatar">N</div>
  <div class="author-info"><span class="author-name">${esc(post.author || 'NOW Studio')}</span><span class="author-role">Wedding &amp; Pre-Wedding Photography</span></div>
</div>
${rel.length ? `<section class="related"><h2 class="related-title">Bài viết khác</h2><div class="related-grid">
${rel.map((p) => `<a class="related-card" href="${esc(postUrl(p))}"><div class="related-thumb">${p.cover ? `<img src="${esc(R(smallSrc(p.cover, p.coverSz)))}" alt="" loading="lazy">` : '<div class="related-thumb-fill" style="background:linear-gradient(135deg,#e2d5c5,#ccb99e)"></div>'}</div><div class="related-cat">${esc(CATS[p.cat] || '')}</div><div class="related-name">${esc(p.title)}</div></a>`).join('\n')}
</div></section>` : ''}
<footer><div class="footer-inner"><a href="/" class="logo">NOW<span>·</span>STUDIO</a><a href="/">www.nowstudio.vn</a></div></footer>
<div class="read-bar" aria-hidden="true"><i></i></div>
<script>
(function(){
  var bar=document.querySelector('.read-bar i'),art=document.querySelector('.post-body');
  var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function prog(){var r=art.getBoundingClientRect(),h=r.height-innerHeight*.6,v=Math.min(1,Math.max(0,(-r.top+innerHeight*.2)/h));bar.style.transform='scaleX('+v+')'}
  addEventListener('scroll',prog,{passive:true});addEventListener('resize',prog);prog();
  var els=[].slice.call(document.querySelectorAll('.post-body mark.hl,.post-body .post-fig,.post-body h2,.post-body blockquote.pull'));
  if(rm||!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('on')});return}
  document.documentElement.classList.add('js-rv');
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target)}})},{rootMargin:'0px 0px -12% 0px',threshold:.15});
  els.forEach(function(e){io.observe(e)});
})();
</script>
</body>
</html>`;
}

/* thẻ bài ở trang danh sách blog */
export function cardHtml(p, featured, R) {
  R = R || ((x) => '/' + x);
  const thumb = p.cover ? `<img src="${esc(R(smallSrc(p.cover, p.coverSz, featured ? 1400 : 900)))}" alt="" style="width:100%;height:100%;object-fit:cover;display:block">`
    : '<div class="thumb-fill" style="background:linear-gradient(135deg,#e6d9cc,#d0bda8)"></div>';
  const body = `<div class="blog-cat">${esc(CATS[p.cat] || '')}</div>
<div class="blog-title">${esc(p.title)}</div>
<p class="blog-excerpt">${esc(p.excerpt || excerptOf(p.blocks))}</p>
<div class="blog-meta"><span>${esc(fmtDate(p.date))} · ${p.readMin || readMinutes(p.blocks)} phút đọc</span><span class="blog-read-more">Đọc tiếp ${ARROW}</span></div>`;
  return `<a class="blog-card${featured ? ' featured' : ''}" href="${esc(postUrl(p))}" data-cat="${esc(p.cat)}" data-cms="1"><div class="blog-thumb">${thumb}</div>${featured ? `<div>${body}</div>` : body}</a>`;
}

/* ── dán cả bài: tự chia tiêu đề / đoạn / danh sách ── */
export function parsePaste(raw, opts) {
  opts = opts || {};
  let lines = String(raw || '').replace(/\r/g, '').split('\n').map((l) => l.trim());
  let title = '';
  while (lines.length && !lines[0]) lines.shift();
  if (opts.takeTitle && lines.length) title = lines.shift().replace(/^#+\s*/, '');
  /* bỏ phần ký tên cuối bài */
  const tail = () => { while (lines.length && !lines[lines.length - 1]) lines.pop(); return lines[lines.length - 1] || ''; };
  if (/^website\s*:/i.test(tail())) { lines.pop(); if (/^now\s*studio$/i.test(tail())) lines.pop(); }
  else if (/^now\s*studio$/i.test(tail())) lines.pop();

  const units = [];       // gom theo dòng trống
  lines.forEach((l, i) => { if (l) units.push({ l, prevBlank: i === 0 || !lines[i - 1] }); });
  const blocks = [];
  const nextText = (i) => (units[i + 1] ? units[i + 1].l : '');
  for (let i = 0; i < units.length; i++) {
    const l = units[i].l;
    const li = /^(?:[*\-•–]\s+)(.+)$/.exec(l);
    if (li) {
      const last = blocks[blocks.length - 1];
      if (last && last.t === 'ul') last.items.push(li[1]); else blocks.push({ t: 'ul', items: [li[1]] });
      continue;
    }
    let m;
    if ((m = /^#{1,2}\s+(.+)$/.exec(l))) { blocks.push({ t: 'h2', x: m[1] }); continue; }
    if ((m = /^#{3,}\s+(.+)$/.exec(l))) { blocks.push({ t: 'h3', x: m[1] }); continue; }
    if ((m = /^>\s*(.+)$/.exec(l))) { blocks.push({ t: 'quote', x: m[1] }); continue; }
    const short = l.length <= 110 && !/[.,;:!…”"’'»)]$/.test(l);
    if (/^\d{1,2}[.)]\s+\S/.test(l) && short) { blocks.push({ t: 'h2', x: l }); continue; }
    const nx = nextText(i);
    const asks = /\?$/.test(l) && !/[“"]/.test(l);
    if ((short || asks) && l.length <= 90 && nx && !/^[*\-•–]\s/.test(nx) && (asks || nx.length > l.length * 0.7)) {
      blocks.push({ t: 'h3', x: l }); continue;
    }
    blocks.push({ t: 'p', x: l });
  }
  if (opts.takeTitle) {
    const f = blocks.findIndex((b) => b.t === 'p');
    if (f === 0 && blocks[0].x.length < 260) blocks[0].t = 'lead';
  }
  return { title, blocks };
}
