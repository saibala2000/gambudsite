(function () {
  const loginCard = document.getElementById('login-card');
  const dashboard = document.getElementById('admin-dashboard');
  const toastEl = document.getElementById('toast');

  function showToast(message, isError) {
    toastEl.textContent = message;
    toastEl.className = 'toast show' + (isError ? ' error' : '');
    setTimeout(() => { toastEl.className = 'toast'; }, 2800);
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
  }

  async function api(url, options) {
    const res = await fetch(url, {
      headers: options && options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : undefined,
      ...options
    });
    let data = null;
    try { data = await res.json(); } catch (e) { /* no body */ }
    if (!res.ok) throw new Error((data && data.error) || 'Request failed');
    return data;
  }

  // ---------- Auth ----------
  async function checkAuth() {
    const me = await api('/api/auth/me');
    if (me.loggedIn) {
      loginCard.classList.add('hidden');
      dashboard.classList.add('visible');
      document.getElementById('admin-username').textContent = me.username;
      loadAllPanels();
    } else {
      loginCard.classList.remove('hidden');
      dashboard.classList.remove('visible');
    }
  }

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const messageBox = document.getElementById('login-message');
    messageBox.className = 'form-message';
    try {
      const username = document.getElementById('username').value.trim();
      const password = document.getElementById('password').value;
      await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
      checkAuth();
    } catch (err) {
      messageBox.textContent = err.message;
      messageBox.className = 'form-message error';
    }
  });

  document.getElementById('logout-btn').addEventListener('click', async () => {
    await api('/api/auth/logout', { method: 'POST' });
    checkAuth();
  });

  // ---------- Tabs ----------
  document.querySelectorAll('.admin-tabs button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.admin-tabs button').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.querySelector(`.admin-panel[data-panel="${btn.dataset.tab}"]`).classList.add('active');
    });
  });

  function loadAllPanels() {
    loadContent();
    loadServices();
    loadMedia();
    loadCustomers();
  }

  // ---------- Content ----------
  async function loadContent() {
    const content = await api('/api/content');
    document.getElementById('c-company-name').value = content.companyName || '';
    document.getElementById('c-hero-title').value = content.hero.title || '';
    document.getElementById('c-hero-subtitle').value = content.hero.subtitle || '';
    document.getElementById('c-about-heading').value = content.about.heading || '';
    document.getElementById('c-about-body').value = content.about.body || '';
    document.getElementById('c-address').value = content.contactInfo.address || '';
    document.getElementById('c-phone').value = content.contactInfo.phone || '';
    document.getElementById('c-email').value = content.contactInfo.email || '';
    document.getElementById('current-logo-img').src = content.logo;
    updateHeroVideoPreview(content.hero.video);
  }

  function updateHeroVideoPreview(videoUrl) {
    const wrap = document.getElementById('hero-video-preview-wrap');
    const empty = document.getElementById('hero-video-empty');
    const removeBtn = document.getElementById('hero-video-remove-btn');
    const preview = document.getElementById('hero-video-preview');
    if (videoUrl) {
      preview.src = videoUrl;
      wrap.style.display = 'flex';
      empty.style.display = 'none';
      removeBtn.style.display = 'inline-flex';
    } else {
      preview.removeAttribute('src');
      wrap.style.display = 'none';
      empty.style.display = 'block';
      removeBtn.style.display = 'none';
    }
  }

  document.getElementById('content-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/content', {
        method: 'PUT',
        body: JSON.stringify({
          companyName: document.getElementById('c-company-name').value.trim(),
          hero: {
            title: document.getElementById('c-hero-title').value.trim(),
            subtitle: document.getElementById('c-hero-subtitle').value.trim()
          },
          about: {
            heading: document.getElementById('c-about-heading').value.trim(),
            body: document.getElementById('c-about-body').value.trim()
          },
          contactInfo: {
            address: document.getElementById('c-address').value.trim(),
            phone: document.getElementById('c-phone').value.trim(),
            email: document.getElementById('c-email').value.trim()
          }
        })
      });
      showToast('Content saved');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // ---------- Services ----------
  const serviceForm = document.getElementById('service-form');
  const serviceCancelBtn = document.getElementById('service-cancel-btn');

  async function loadServices() {
    const services = await api('/api/services');
    const list = document.getElementById('services-list');
    if (!services.length) {
      list.innerHTML = '<div class="empty-state">No services yet.</div>';
      return;
    }
    list.innerHTML = services.map(s => `
      <div class="item-row">
        <div class="item-main">
          <strong>${s.icon || ''} ${escapeHtml(s.title)}</strong>
          <span>${escapeHtml(s.description)}</span>
        </div>
        <div class="row-actions">
          <button class="edit-btn" data-id="${s.id}">Edit</button>
          <button class="delete-btn" data-id="${s.id}">Delete</button>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('.edit-btn').forEach(btn => btn.addEventListener('click', () => {
      const service = services.find(s => s.id === Number(btn.dataset.id));
      document.getElementById('s-id').value = service.id;
      document.getElementById('s-icon').value = service.icon || '';
      document.getElementById('s-title').value = service.title;
      document.getElementById('s-description').value = service.description;
      document.getElementById('service-form-heading').textContent = 'Edit Service';
      document.getElementById('service-submit-btn').textContent = 'Update Service';
      serviceCancelBtn.style.display = 'inline-flex';
      serviceForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }));

    list.querySelectorAll('.delete-btn').forEach(btn => btn.addEventListener('click', async () => {
      if (!confirm('Delete this service?')) return;
      try {
        await api(`/api/services/${btn.dataset.id}`, { method: 'DELETE' });
        showToast('Service deleted');
        loadServices();
      } catch (err) {
        showToast(err.message, true);
      }
    }));
  }

  function resetServiceForm() {
    serviceForm.reset();
    document.getElementById('s-id').value = '';
    document.getElementById('service-form-heading').textContent = 'Add New Service';
    document.getElementById('service-submit-btn').textContent = 'Add Service';
    serviceCancelBtn.style.display = 'none';
  }

  serviceCancelBtn.addEventListener('click', resetServiceForm);

  serviceForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('s-id').value;
    const payload = {
      icon: document.getElementById('s-icon').value.trim(),
      title: document.getElementById('s-title').value.trim(),
      description: document.getElementById('s-description').value.trim()
    };
    try {
      if (id) {
        await api(`/api/services/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Service updated');
      } else {
        await api('/api/services', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Service added');
      }
      resetServiceForm();
      loadServices();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // ---------- Logo ----------
  document.getElementById('logo-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fileInput = document.getElementById('logo-file');
    if (!fileInput.files.length) return;
    const formData = new FormData();
    formData.append('logo', fileInput.files[0]);
    try {
      const content = await api('/api/content/logo', { method: 'POST', body: formData });
      document.getElementById('current-logo-img').src = content.logo + '?t=' + Date.now();
      document.querySelectorAll('.brand-logo').forEach(img => { img.src = content.logo + '?t=' + Date.now(); });
      fileInput.value = '';
      showToast('Logo updated');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.getElementById('hero-video-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fileInput = document.getElementById('hero-video-file');
    if (!fileInput.files.length) return;
    const formData = new FormData();
    formData.append('video', fileInput.files[0]);
    try {
      const content = await api('/api/content/hero-video', { method: 'POST', body: formData });
      updateHeroVideoPreview(content.hero.video + '?t=' + Date.now());
      fileInput.value = '';
      showToast('Background video updated');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.getElementById('hero-video-remove-btn').addEventListener('click', async () => {
    if (!confirm('Remove the background video from the home page?')) return;
    try {
      await api('/api/content/hero-video', { method: 'DELETE' });
      updateHeroVideoPreview(null);
      showToast('Background video removed');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // ---------- Media ----------
  const mediaTypeSelect = document.getElementById('m-type');
  const mFileField = document.getElementById('m-file-field');
  const mUrlField = document.getElementById('m-url-field');

  function toggleMediaFields() {
    const needsFile = mediaTypeSelect.value === 'image' || mediaTypeSelect.value === 'video';
    mFileField.style.display = needsFile ? '' : 'none';
    mUrlField.style.display = needsFile ? 'none' : '';
    document.getElementById('m-url').placeholder = mediaTypeSelect.value === 'youtube'
      ? 'https://www.youtube.com/watch?v=...'
      : 'https://...';
  }
  mediaTypeSelect.addEventListener('change', toggleMediaFields);
  toggleMediaFields();

  async function loadMedia() {
    const items = await api('/api/media');
    const list = document.getElementById('media-list');
    if (!items.length) {
      list.innerHTML = '<div class="empty-state">No media yet.</div>';
      return;
    }
    list.innerHTML = items.map(m => `
      <div class="item-row">
        <div class="item-main">
          <strong>${escapeHtml(m.title)}</strong>
          <span>${m.type} &middot; ${escapeHtml(m.url)}</span>
        </div>
        <div class="row-actions">
          <button class="delete-btn" data-id="${m.id}">Delete</button>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('.delete-btn').forEach(btn => btn.addEventListener('click', async () => {
      if (!confirm('Delete this media item?')) return;
      try {
        await api(`/api/media/${btn.dataset.id}`, { method: 'DELETE' });
        showToast('Media deleted');
        loadMedia();
      } catch (err) {
        showToast(err.message, true);
      }
    }));
  }

  document.getElementById('media-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const type = mediaTypeSelect.value;
    const title = document.getElementById('m-title').value.trim();
    const formData = new FormData();
    formData.append('type', type);
    formData.append('title', title);

    if (type === 'image' || type === 'video') {
      const fileInput = document.getElementById('m-file');
      if (!fileInput.files.length) { showToast('Please choose a file', true); return; }
      formData.append('file', fileInput.files[0]);
    } else {
      const url = document.getElementById('m-url').value.trim();
      if (!url) { showToast('Please enter a URL', true); return; }
      formData.append('url', url);
    }

    try {
      await api('/api/media', { method: 'POST', body: formData });
      showToast('Media added');
      e.target.reset();
      toggleMediaFields();
      loadMedia();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // ---------- Customers ----------
  async function loadCustomers() {
    const customers = await api('/api/customers');
    const body = document.getElementById('customers-body');
    if (!customers.length) {
      body.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--color-text-muted);">No submissions yet.</td></tr>';
      return;
    }
    body.innerHTML = customers.map(c => `
      <tr>
        <td>${escapeHtml(c.name)}</td>
        <td>${escapeHtml(c.phone)}</td>
        <td>${escapeHtml(c.address)}</td>
        <td>${escapeHtml(c.message)}</td>
        <td>${new Date(c.createdAt).toLocaleString()}</td>
        <td><button class="delete-btn" data-id="${c.id}">Delete</button></td>
      </tr>
    `).join('');

    body.querySelectorAll('.delete-btn').forEach(btn => btn.addEventListener('click', async () => {
      if (!confirm('Delete this customer record?')) return;
      try {
        await api(`/api/customers/${btn.dataset.id}`, { method: 'DELETE' });
        showToast('Customer deleted');
        loadCustomers();
      } catch (err) {
        showToast(err.message, true);
      }
    }));
  }

  document.addEventListener('DOMContentLoaded', checkAuth);
})();
