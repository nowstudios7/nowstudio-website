/* NOW·STUDIO: album cũ + hash router #album/... Chép nguyên từ index.html bản trước để không gãy link cũ. */
// ── ALBUM DATA & HASH ROUTER ──
const __res = (window.__resources || {});
const _r = key => __res[key] || `https://images.unsplash.com/photo-1519741497674-611481863552?w=800&q=80&fit=crop`;
const albumData = {
  vow: {
    label: 'Wedding',
    title: 'The Vow',
    desc: 'Lời hứa thì thầm, tình yêu vĩnh cửu — những khoảnh khắc thiêng liêng nhất của ngày trọng đại.',
    photos: [
      { src: _r('img_couple1'), title: 'Lời Hứa', sub: 'Ceremony' },
      { src: _r('img_couple2'), title: 'Nhẫn Cưới', sub: 'Detail' },
      { src: _r('img_dance'), title: 'Điệu Nhảy', sub: 'Reception' },
      { src: _r('img_portrait'), title: 'Cặp Đôi', sub: 'Portrait' },
      { src: _r('img_bridal'), title: 'Cô Dâu', sub: 'Bridal' },
      { src: _r('img_outdoor'), title: 'Nụ Hôn', sub: 'Ceremony' },
    ]
  },
  details: {
    label: 'Bridal',
    title: 'Chi Tiết Tinh Tế',
    desc: 'Từng đường chỉ, từng ánh sáng đều kể câu chuyện — vẻ đẹp ẩn trong từng chi tiết nhỏ nhất.',
    photos: [
      { src: _r('img_bridal'), title: 'Váy Cưới', sub: 'Bridal Gown' },
      { src: _r('img_couple2'), title: 'Hoa Cưới', sub: 'Florals' },
      { src: _r('img_couple1'), title: 'Trang Sức', sub: 'Jewelry' },
      { src: _r('img_portrait'), title: 'Nhẫn', sub: 'Rings' },
      { src: _r('img_dance'), title: 'Giày Cô Dâu', sub: 'Shoes' },
    ]
  },
  ceremony: {
    label: 'Ceremony',
    title: 'Lễ Cưới',
    desc: 'Nơi hai tâm hồn hòa làm một — khoảnh khắc thiêng liêng trước gia đình và bạn bè.',
    photos: [
      { src: _r('img_outdoor'), title: 'Lễ Đường', sub: 'Aisle' },
      { src: _r('img_couple1'), title: 'Trao Nhẫn', sub: 'Rings' },
      { src: _r('img_couple2'), title: 'Hoa Trang Trí', sub: 'Decor' },
      { src: _r('img_portrait'), title: 'Nụ Hôn Đầu', sub: 'First Kiss' },
      { src: _r('img_bridal'), title: 'Cô Dâu Tiến Vào', sub: 'Bridal Walk' },
      { src: _r('img_dance'), title: 'Vợ Chồng Mới', sub: 'Newlyweds' },
    ]
  },
  reception: {
    label: 'Reception',
    title: 'Tiệc Cưới',
    desc: 'Niềm vui, tiếng cười và những khoảnh khắc khó quên trong đêm tiệc mừng.',
    photos: [
      { src: _r('img_dance'), title: 'Khai Tiệc', sub: 'Grand Entrance' },
      { src: _r('img_portrait'), title: 'Cụng Ly', sub: 'Toast' },
      { src: _r('img_couple1'), title: 'Cắt Bánh', sub: 'Cake' },
      { src: _r('img_couple2'), title: 'Nhảy Múa', sub: 'Dancing' },
      { src: _r('img_bridal'), title: 'Gia Đình', sub: 'Family' },
    ]
  },
  dance: {
    label: 'First Dance',
    title: 'Điệu Nhảy Đầu Tiên',
    desc: 'Tình yêu được biên đạo bởi số phận, ghi lại bằng đam mê — bài nhảy đầu tiên của hai vợ chồng.',
    photos: [
      { src: _r('img_dance'), title: 'Bài Nhảy Đầu', sub: 'First Dance' },
      { src: _r('img_couple1'), title: 'Ánh Đèn', sub: 'Under Lights' },
      { src: _r('img_portrait'), title: 'Nụ Cười', sub: 'Smile' },
      { src: _r('img_couple2'), title: 'Vòng Tay', sub: 'Embrace' },
    ]
  },
  portraits: {
    label: 'Portrait',
    title: 'Chân Dung',
    desc: 'Trong những ánh mắt và khoảnh khắc dịu dàng — vẻ đẹp chân thực của tình yêu.',
    photos: [
      { src: _r('img_portrait'), title: 'Bên Nhau', sub: 'Together' },
      { src: _r('img_couple1'), title: 'Khoảnh Khắc Riêng', sub: 'Intimate' },
      { src: _r('img_bridal'), title: 'Chi Tiết', sub: 'Close Up' },
      { src: _r('img_dance'), title: 'Ánh Vàng', sub: 'Golden Light' },
      { src: _r('img_couple2'), title: 'Nụ Cười', sub: 'Smile' },
      { src: _r('img_outdoor'), title: 'Cặp Đôi', sub: 'Couple' },
    ]
  },
  flowers: {
    label: 'Florals',
    title: 'Hoa Cưới',
    desc: 'Thơ ca của thiên nhiên dệt vào ngày trọng đại — từng bông hoa đều chứa đựng một ý nghĩa.',
    photos: [
      { src: _r('img_couple2'), title: 'Bó Hoa Cô Dâu', sub: 'Bouquet' },
      { src: _r('img_bridal'), title: 'Trang Trí Bàn', sub: 'Centerpiece' },
      { src: _r('img_dance'), title: 'Cổng Hoa', sub: 'Arch' },
      { src: _r('img_portrait'), title: 'Chi Tiết Hoa', sub: 'Detail' },
    ]
  },
  sunset: {
    label: 'Golden Hour',
    title: 'Hoàng Hôn Vàng',
    desc: 'Khi ngày tàn dần vào mãi mãi — ánh vàng của hoàng hôn tô điểm cho tình yêu thêm lung linh.',
    photos: [
      { src: _r('img_couple2'), title: 'Hoàng Hôn', sub: 'Sunset' },
      { src: _r('img_couple1'), title: 'Bóng Ngược Sáng', sub: 'Silhouette' },
      { src: _r('img_portrait'), title: 'Ánh Vàng', sub: 'Golden' },
      { src: _r('img_outdoor'), title: 'Bình Minh', sub: 'Dawn' },
      { src: _r('img_dance'), title: 'Cuối Ngày', sub: 'Last Light' },
    ]
  }
};

let lbPhotos = [], lbIdx = 0;

function openAlbum(albumId) {
  const album = albumData[albumId];
  if (!album) return;
  document.getElementById('albumLabel').textContent = album.label;
  document.getElementById('albumTitle').textContent = album.title;
  document.getElementById('albumDesc').textContent = album.desc;
  document.getElementById('albumHeaderTitle').textContent = album.title;
  document.getElementById('albumHeaderCount').textContent = album.photos.length + ' ảnh';

  const masonry = document.getElementById('albumMasonry');
  masonry.innerHTML = '';
  lbPhotos = album.photos;

  album.photos.forEach((photo, i) => {
    const div = document.createElement('div');
    div.className = 'album-photo';
    div.innerHTML = `
      <img src="${photo.src}" alt="${photo.title}" loading="lazy">
      <div class="album-photo-cap">
        <span>${photo.title}</span>
        <small>${photo.sub}</small>
      </div>`;
    div.onclick = () => openLightbox(i);
    masonry.appendChild(div);
  });

  const page = document.getElementById('album-page');
  page.classList.add('open');
  page.scrollTop = 0;
  window.location.hash = 'album/' + albumId;
  document.body.style.overflow = 'hidden';
}

function closeAlbum() {
  document.getElementById('album-page').classList.remove('open');
  document.body.style.overflow = '';
  history.pushState('', document.title, window.location.pathname + window.location.search);
}

function openLightbox(idx) {
  lbIdx = idx;
  document.getElementById('lbImg').src = lbPhotos[idx].src;
  document.getElementById('albumLightbox').classList.add('open');
}
function closeLightbox() { document.getElementById('albumLightbox').classList.remove('open'); }
function lbNav(dir) {
  lbIdx = (lbIdx + dir + lbPhotos.length) % lbPhotos.length;
  document.getElementById('lbImg').src = lbPhotos[lbIdx].src;
}

// Wire up gallery items
document.querySelectorAll('.gallery-item[data-album]').forEach(item => {
  item.style.cursor = 'pointer';
  item.addEventListener('click', () => openAlbum(item.dataset.album));
});

// Keyboard nav for lightbox
document.addEventListener('keydown', e => {
  if (document.getElementById('albumLightbox').classList.contains('open')) {
    if (e.key === 'ArrowLeft') lbNav(-1);
    if (e.key === 'ArrowRight') lbNav(1);
    if (e.key === 'Escape') closeLightbox();
  } else if (document.getElementById('album-page').classList.contains('open')) {
    if (e.key === 'Escape') closeAlbum();
  }
});

// Hash routing on load
if (window.location.hash.startsWith('#album/')) {
  openAlbum(window.location.hash.replace('#album/', ''));
}

// Portfolio hero scroll reveal
const portfolioHero = document.getElementById('portfolio-hero');
if (portfolioHero) {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } });
  }, { threshold: 0.2 });
  obs.observe(portfolioHero);
}

// Drag-to-scroll gallery
const track = document.getElementById('gallery-track');
if (track) {
  let isDown = false, startX, scrollLeft;
  track.addEventListener('mousedown', e => { isDown = true; track.classList.add('active'); startX = e.pageX - track.offsetLeft; scrollLeft = track.scrollLeft; });
  track.addEventListener('mouseleave', () => { isDown = false; });
  track.addEventListener('mouseup', () => { isDown = false; });
  track.addEventListener('mousemove', e => {
    if (!isDown) return; e.preventDefault();
    const x = e.pageX - track.offsetLeft;
    track.scrollLeft = scrollLeft - (x - startX) * 1.5;
  });
}
