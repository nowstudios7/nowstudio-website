(() => {
  const photos = [...document.querySelectorAll('.post-masonry figure img')];
  const dialog = document.querySelector('.family-album-view');
  const trigger = document.querySelector('.family-album-btn');
  if (!dialog || !trigger || !photos.length) return;
  const image = dialog.querySelector('img');
  const count = dialog.querySelector('.family-album-count');
  let index = 0;
  let startX = 0;
  function show(next) {
    index = (next + photos.length) % photos.length;
    image.src = photos[index].src;
    image.alt = `Ảnh ${index + 1}`;
    count.textContent = `${index + 1} / ${photos.length}`;
  }
  function open(first) {
    show(first);
    dialog.showModal();
  }
  photos.forEach((photo, position) => {
    photo.tabIndex = 0;
    photo.setAttribute('aria-label', `Mở ảnh ${position + 1}`);
    photo.addEventListener('click', () => open(position));
    photo.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open(position);
      }
    });
  });
  trigger.addEventListener('click', () => open(0));
  dialog.querySelector('.family-album-close').onclick = () => dialog.close();
  dialog.querySelector('.family-album-prev').onclick = () => show(index - 1);
  dialog.querySelector('.family-album-next').onclick = () => show(index + 1);
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(index - 1);
    if (event.key === 'ArrowRight') show(index + 1);
  });
  dialog.addEventListener('touchstart', event => { startX = event.touches[0].clientX; }, { passive: true });
  dialog.addEventListener('touchend', event => {
    const delta = event.changedTouches[0].clientX - startX;
    if (Math.abs(delta) > 45) show(index + (delta < 0 ? 1 : -1));
  }, { passive: true });
})();
