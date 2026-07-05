(function () {
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  }

  function youtubeId(url) {
    const patterns = [
      /(?:youtu\.be\/)([\w-]{11})/,
      /(?:youtube\.com\/watch\?v=)([\w-]{11})/,
      /(?:youtube\.com\/embed\/)([\w-]{11})/,
      /(?:youtube\.com\/shorts\/)([\w-]{11})/
    ];
    for (const re of patterns) {
      const m = url.match(re);
      if (m) return m[1];
    }
    return null;
  }

  function renderThumb(item) {
    if (item.type === 'image') {
      return `<div class="media-thumb"><img src="${item.url}" alt="${escapeHtml(item.title)}"></div>`;
    }
    if (item.type === 'video') {
      return `<div class="media-thumb"><video src="${item.url}" controls></video></div>`;
    }
    if (item.type === 'youtube') {
      const id = youtubeId(item.url);
      if (id) {
        return `<div class="media-thumb"><iframe src="https://www.youtube.com/embed/${id}" title="${escapeHtml(item.title)}" allowfullscreen></iframe></div>`;
      }
      return `<div class="media-thumb link-thumb">▶️</div>`;
    }
    return `<a href="${item.url}" target="_blank" rel="noopener noreferrer"><div class="media-thumb link-thumb">🔗</div></a>`;
  }

  async function loadMedia() {
    const grid = document.getElementById('media-grid');
    try {
      const res = await fetch('/api/media');
      const items = await res.json();
      if (!items.length) {
        grid.innerHTML = '<div class="empty-state">No media has been added yet.</div>';
        return;
      }
      grid.innerHTML = items.map(item => `
        <div class="media-card">
          ${renderThumb(item)}
          <div class="media-info">
            <span class="media-type-tag">${item.type}</span>
            <h4>${item.type === 'link' ? `<a href="${item.url}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)}</a>` : escapeHtml(item.title)}</h4>
          </div>
        </div>
      `).join('');
    } catch (err) {
      grid.innerHTML = '<div class="empty-state">Unable to load media right now.</div>';
      console.error(err);
    }
  }

  document.addEventListener('DOMContentLoaded', loadMedia);
})();
