/* global window, document, SurtiaRms, SurtiaApi, Surtia */
(function () {
  'use strict';

  const { escapeHtml, icon } = Surtia;

  let usuarios = [];
  let tiendas = [];

  (async function init() {
    try {
      await SurtiaRms.init({ active: 'usuarios', title: 'Usuarios' });
    } catch {
      return;
    }

    const main = document.getElementById('main');
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Usuarios y roles</h1>
          <p class="muted">Administrador y Empleado, con tiendas asignadas.</p>
        </div>
      </div>

      <div class="split-layout">
        <div class="card">
          <h2>Usuarios</h2>
          <div id="tabla" class="table-wrap"></div>
        </div>

        <form id="form" class="card">
          <h2>Nuevo usuario</h2>
          <div class="field"><label for="nombre">Nombre</label><input id="nombre" required maxlength="100" /></div>
          <div class="field"><label for="email">Email</label><input id="email" type="email" required maxlength="150" /></div>
          <div class="field"><label for="password">Contraseña</label><input id="password" type="password" required minlength="6" /></div>
          <div class="field">
            <label for="id_rol">Rol</label>
            <select id="id_rol">
              <option value="2">EMPLEADO</option>
              <option value="1">ADMINISTRADOR</option>
            </select>
          </div>
          <div class="field">
            <label>Tiendas</label>
            <div id="tiendas" class="checkbox-grid"></div>
          </div>
          <div id="form-error" class="error"></div>
          <button class="btn" type="submit">Crear usuario</button>
        </form>
      </div>
    `;

    const form = document.getElementById('form');
    const formError = document.getElementById('form-error');

    function renderTiendasChecks() {
      const container = document.getElementById('tiendas');
      if (!tiendas.length) {
        container.innerHTML = '<span class="muted small">Sin tiendas.</span>';
        return;
      }
      container.innerHTML = tiendas
        .map(
          (t) =>
            `<label><input type="checkbox" value="${t.id_tienda}" /> ${escapeHtml(t.nombre)}</label>`,
        )
        .join('');
    }

    function renderUsuarios() {
      const container = document.getElementById('tabla');
      if (!usuarios.length) {
        container.innerHTML = '<p class="muted" style="padding:1rem">Sin usuarios.</p>';
        return;
      }
      container.innerHTML = `
        <table>
          <thead>
            <tr><th>Usuario</th><th>Email</th><th>Tiendas</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            ${usuarios
              .map(
                (u) => `
              <tr>
                <td><strong>${escapeHtml(u.nombre)}</strong><div class="small muted">${escapeHtml(u.rol)}</div></td>
                <td>${escapeHtml(u.email)}</td>
                <td>${(u.tiendas || []).map((t) => escapeHtml(t.nombre)).join(', ') || '—'}</td>
                <td><span class="badge ${u.activo ? 'success' : 'danger'}">${u.activo ? 'Activo' : 'Inactivo'}</span></td>
                <td>
                  <div class="table-actions">
                    ${
                      u.activo
                        ? `<button class="icon-btn danger" data-id="${u.id_usuario}" type="button" title="Desactivar">${icon('trash', 15)}</button>`
                        : ''
                    }
                  </div>
                </td>
              </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      `;
    }

    async function load() {
      try {
        [usuarios, tiendas] = await Promise.all([
          SurtiaApi.get('/usuarios'),
          SurtiaApi.get('/tiendas'),
        ]);
        renderUsuarios();
        renderTiendasChecks();
      } catch (error) {
        formError.textContent = error.message;
      }
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      formError.textContent = '';
      const tiendasSeleccionadas = [
        ...document.querySelectorAll('#tiendas input:checked'),
      ].map((input) => Number(input.value));
      const payload = {
        nombre: document.getElementById('nombre').value.trim(),
        email: document.getElementById('email').value.trim(),
        password: document.getElementById('password').value,
        id_rol: Number(document.getElementById('id_rol').value),
        tiendas: tiendasSeleccionadas,
      };

      try {
        await SurtiaApi.post('/usuarios', payload);
        form.reset();
        await load();
      } catch (error) {
        formError.textContent = error.message;
      }
    });

    document.getElementById('tabla').addEventListener('click', async (event) => {
      const button = event.target.closest('button[data-id]');
      if (!button) return;
      const user = usuarios.find(
        (u) => Number(u.id_usuario) === Number(button.dataset.id),
      );
      if (!user) return;
      if (!window.confirm('¿Desactivar el usuario ' + user.nombre + '?')) return;
      try {
        await SurtiaApi.del('/usuarios/' + user.id_usuario);
        await load();
      } catch (error) {
        formError.textContent = error.message;
      }
    });

    await load();
  })();
})();
