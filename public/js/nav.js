(function () {
  function setActiveLink() {
    const page = document.body.getAttribute('data-page');
    document.querySelectorAll('.nav-links a[data-page]').forEach(link => {
      link.classList.toggle('active', link.getAttribute('data-page') === page);
    });
  }

  function setupToggle() {
    const toggle = document.querySelector('.nav-toggle');
    const links = document.querySelector('.nav-links');
    if (!toggle || !links) return;
    toggle.addEventListener('click', () => {
      links.classList.toggle('open');
    });
    links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => links.classList.remove('open')));
  }

  function setupScrollShadow() {
    const header = document.querySelector('.site-header');
    if (!header) return;
    const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll);
    onScroll();
  }

  async function loadBranding() {
    try {
      const res = await fetch('/api/content');
      const content = await res.json();
      document.querySelectorAll('.brand-logo').forEach(img => { img.src = content.logo; });
      document.querySelectorAll('.brand-name').forEach(el => { el.textContent = content.companyName; });
      document.querySelectorAll('.footer-company-name').forEach(el => { el.textContent = content.companyName; });
      document.title = document.title.replace('GAMBUD Enterprises', content.companyName);
      window.__siteContent = content;
      document.dispatchEvent(new CustomEvent('site-content-loaded', { detail: content }));
    } catch (err) {
      console.error('Failed to load site content', err);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    setActiveLink();
    setupToggle();
    setupScrollShadow();
    loadBranding();
  });
})();
