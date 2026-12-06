/* global window, document, SurtiaApi, Surtia */
(function () {
  'use strict';

  const nameEl = document.getElementById('user-name');
  const roleEl = document.getElementById('user-role');
  const avatarEl = document.getElementById('user-avatar');
  const storeEl = document.getElementById('store-info');
  const rmsCard = document.getElementById('card-rms');
  const errorEl = document.getElementById('error');

  function initials(name) {
    return String(name || '?')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  }

  document.querySelectorAll('[data-icon]').forEach((element) => {
    element.innerHTML = Surtia.icon(element.dataset.icon, 22);
  });

  document.getElementById('logout').addEventListener('click', () => {
    SurtiaApi.logout();
  });

  SurtiaApi.me()
    .then((user) => {
      nameEl.textContent = user.nombre;
      roleEl.textContent = user.rol;
      avatarEl.textContent = initials(user.nombre);

      const tiendas = user.tiendas || [];
      storeEl.innerHTML = tiendas.length
        ? tiendas
            .map(
              (tienda) =>
                `<span>${Surtia.icon('store', 14)}${Surtia.escapeHtml(tienda.nombre)}</span>`,
            )
            .join('')
        : '<span>Sin tiendas asignadas</span>';

      if (user.rol === 'ADMINISTRADOR') {
        rmsCard.classList.remove('hidden');
      }
    })
    .catch((error) => {
      errorEl.textContent = error.message;
      window.location.href = '/login.html';
    });
})();
