(function () {
  document.addEventListener('site-content-loaded', (e) => {
    const c = e.detail.contactInfo || {};
    document.getElementById('contact-address').textContent = c.address || '';
    document.getElementById('contact-phone').textContent = c.phone || '';
    document.getElementById('contact-email').textContent = c.email || '';
  });

  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('contact-form');
    const messageBox = document.getElementById('form-message');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      messageBox.className = 'form-message';
      const payload = {
        name: document.getElementById('name').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        address: document.getElementById('address').value.trim(),
        message: document.getElementById('message').value.trim()
      };

      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Something went wrong');
        messageBox.textContent = 'Thanks! Your message has been sent. We will be in touch soon.';
        messageBox.className = 'form-message success';
        form.reset();
      } catch (err) {
        messageBox.textContent = err.message;
        messageBox.className = 'form-message error';
      }
    });
  });
})();
