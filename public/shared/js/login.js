/* global window, document, SurtiaApi, Surtia */
(function () {
  'use strict';

  document.querySelectorAll('[data-icon]').forEach((element) => {
    element.innerHTML = Surtia.icon(element.dataset.icon, 20);
  });

  const form = document.getElementById('login-form');
  const errorBox = document.getElementById('error');
  const submit = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.textContent = '';
    submit.disabled = true;

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    try {
      await SurtiaApi.post('/auth/login', { email, password });
      window.location.href = '/';
    } catch (error) {
      errorBox.textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  });

  SurtiaApi.me()
    .then(() => {
      window.location.href = '/';
    })
    .catch(() => {
      // sin sesión: permanece en login
    });
})();
