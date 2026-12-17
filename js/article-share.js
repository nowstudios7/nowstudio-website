(() => {
  const title = document.querySelector('main h1, .post-title');
  if (!title) return;
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = '/sections/article-share.css';
  document.head.append(style);

  const share = document.createElement('div');
  share.className = 'article-share';
  share.innerHTML = `<button type="button" class="article-share-trigger" aria-expanded="false">Chia sẻ</button>
    <div class="article-share-options" hidden>
      <button type="button" class="article-share-copy">Sao chép liên kết</button>
      <a target="_blank" rel="noopener noreferrer">Chia sẻ lên Facebook</a>
      <input type="url" aria-label="Liên kết bài viết" readonly hidden>
    </div>
    <span class="article-share-status" role="status"></span>`;
  title.after(share);
  const trigger = share.querySelector('.article-share-trigger');
  const options = share.querySelector('.article-share-options');
  const copy = share.querySelector('.article-share-copy');
  const facebook = options.querySelector('a');
  const input = options.querySelector('input');
  const status = share.querySelector('[role="status"]');
  const canonical = () => {
    const url = document.querySelector('link[rel="canonical"]')?.href;
    if (url && new URL(url).pathname.replace(/\/$/, '') !== '/guide') return url;
    return location.href;
  };
  function setOpen(open) {
    options.hidden = !open;
    input.hidden = true;
    trigger.setAttribute('aria-expanded', String(open));
    if (open) {
      facebook.href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(canonical());
      copy.focus();
    }
  }
  trigger.onclick = async () => {
    status.textContent = '';
    if (navigator.share) {
      try {
        await navigator.share({ title: title.textContent.trim(), url: canonical() });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    setOpen(options.hidden);
  };
  copy.onclick = async () => {
    const url = canonical();
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = 'Đã sao chép liên kết.';
    } catch {
      input.value = url;
      input.hidden = false;
      input.focus();
      input.select();
      status.textContent = 'Chọn lệnh sao chép để lưu liên kết.';
    }
  };
  share.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !options.hidden) {
      setOpen(false);
      trigger.focus();
    }
  });
})();
