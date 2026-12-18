/* Scroll Craft adapter for the featured album in the new direct editor. */
(() => {
  const section = document.querySelector('#album-dai-dien');
  if (!section) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sync = () => {
    const p = reduced.matches ? 1 : Number.parseFloat(getComputedStyle(section).getPropertyValue('--sc-p')) || 0;
    section.style.setProperty('--album-p', Math.max(0, Math.min(1, p)).toFixed(4));
  };

  sync();
  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync, { passive: true });
  reduced.addEventListener?.('change', sync);
})();
