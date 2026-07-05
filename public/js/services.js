(function () {
  async function loadServices() {
    const list = document.getElementById('service-list');
    try {
      const res = await fetch('/api/services');
      const services = await res.json();
      if (!services.length) {
        list.innerHTML = '<div class="empty-state">No services listed yet. Check back soon.</div>';
        return;
      }
      list.innerHTML = services.map((s, i) => `
        <div class="service-card" style="transition-delay:${Math.min(i, 6) * 90}ms">
          <div class="service-icon">${s.icon || '⭐'}</div>
          <div>
            <h3>${escapeHtml(s.title)}</h3>
            <p>${escapeHtml(s.description)}</p>
          </div>
        </div>
      `).join('');
      observeCards();
    } catch (err) {
      list.innerHTML = '<div class="empty-state">Unable to load services right now.</div>';
      console.error(err);
    }
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function observeCards() {
    const cards = document.querySelectorAll('.service-card');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2, rootMargin: '0px 0px -40px 0px' });
    cards.forEach(card => observer.observe(card));
  }

  document.addEventListener('DOMContentLoaded', loadServices);
})();
