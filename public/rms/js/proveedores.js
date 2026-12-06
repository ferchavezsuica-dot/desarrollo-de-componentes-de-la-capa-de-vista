/* global window, document, SurtiaRms, SurtiaApi, Surtia */
(function () {
  'use strict';

  const { escapeHtml, icon } = Surtia;

  let proveedores = [];
  let editingId = null;

  (async function init() {
    try {
      await SurtiaRms.init({ active: 'proveedores', title: 'Proveedores' });
    } catch {
      return;
    }

    const main = document.getElementById('main');
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Proveedores</h1>
          <p class="muted">Catálogo usado por compras y pedidos (MVP 2).</p>
        </div>
        <button id="refresh" class="btn secondary" type="button">Actualizar</button>
      </div>

      <div class="split-layout">
        <div class="card">
          <h2>Listado</h2>
          <div id="tabla" class="table-wrap"></div>
        </div>

        <form id="form" class="card">
          <h2 id="form-title">Nuevo proveedor</h2>
          <div class="field"><label for="razon_social">Razón social</label><input id="razon_social" required maxlength="150" /></div>
          <div class="field"><label for="ruc">RUC</label><input id="ruc" maxlength="11" /></div>
          <div class="field"><label for="telefono">Teléfono</label><input id="telefono" maxlength="20" /></div>
          <div class="field"><label for="email">Email</label><input id="email" type="email" maxlength="150" /></div>
          <div class="field"><label for="direccion">Dirección</label><input id="direccion" maxlength="200" /></div>
          <div class="field checkbox-grid">
            <label><input id="activo" type="checkbox" checked /> Activo</label>
          </div>
          <div id="form-error" class="error"></div>
          <div class="row">
            <button class="btn" type="submit">Guardar</button>
            <button id="cancel" class="btn secondary hidden" type="button">Cancelar</button>
          </div>
        </form>
      </div>
    `;

    const form = document.getElementById('form');
    const formError = document.getElementById('form-error');
    const cancelButton = document.getElementById('cancel');

    function resetForm() {
      editingId = null;
      form.reset();
      document.getElementById('activo').checked = true;
      document.getElementById('form-title').textContent = 'Nuevo proveedor';
      cancelButton.classList.add('hidden');
      formError.textContent = '';
    }

    function renderTable() {
      const container = document.getElementById('tabla');
      if (!proveedores.length) {
        container.innerHTML =
          '<p class="muted" style="padding:1rem">Sin proveedores.</p>';
        return;
      }
      container.innerHTML = `
        <table>
          <thead>
            <tr><th>Razón social</th><th>RUC</th><th>Contacto</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            ${proveedores
              .map(
                (p) => `
              <tr>
                <td>${escapeHtml(p.razon_social)}</td>
                <td>${escapeHtml(p.ruc || '—')}</td>
                <td>
                  <div>${escapeHtml(p.telefono || '—')}</div>
                  <div class="small muted">${escapeHtml(p.email || '')}</div>
                </td>
                <td><span class="badge ${p.activo ? 'success' : 'danger'}">${p.activo ? 'Activo' : 'Inactivo'}</span></td>
                <td>
                  <div class="table-actions">
                    <button class="icon-btn" data-action="edit" data-id="${p.id_proveedor}" type="button" title="Editar">${icon('edit', 15)}</button>
                    <button class="icon-btn danger" data-action="delete" data-id="${p.id_proveedor}" type="button" title="Desactivar">${icon('trash', 15)}</button>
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
        proveedores = await SurtiaApi.get('/proveedores');
        renderTable();
      } catch (error) {
        formError.textContent = error.message;
      }
    }

    function startEdit(proveedor) {
      editingId = proveedor.id_proveedor;
      document.getElementById('razon_social').value = proveedor.razon_social;
      document.getElementById('ruc').value = proveedor.ruc || '';
      document.getElementById('telefono').value = proveedor.telefono || '';
      document.getElementById('email').value = proveedor.email || '';
      document.getElementById('direccion').value = proveedor.direccion || '';
      document.getElementById('activo').checked = Boolean(proveedor.activo);
      document.getElementById('form-title').textContent = 'Editar proveedor';
      cancelButton.classList.remove('hidden');
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      formError.textContent = '';
      const payload = {
        razon_social: document.getElementById('razon_social').value.trim(),
        ruc: document.getElementById('ruc').value.trim() || null,
        telefono: document.getElementById('telefono').value.trim() || null,
        email: document.getElementById('email').value.trim() || null,
        direccion: document.getElementById('direccion').value.trim() || null,
        activo: document.getElementById('activo').checked,
      };

      try {
        if (editingId) {
          await SurtiaApi.put('/proveedores/' + editingId, payload);
        } else {
          await SurtiaApi.post('/proveedores', payload);
        }
        resetForm();
        await load();
      } catch (error) {
        formError.textContent = error.message;
      }
    });

    document.getElementById('tabla').addEventListener('click', async (event) => {
      const button = event.target.closest('button[data-action]');
      if (!button) return;
      const id = Number(button.dataset.id);
      const proveedor = proveedores.find((p) => Number(p.id_proveedor) === id);
      if (!proveedor) return;

      if (button.dataset.action === 'edit') {
        startEdit(proveedor);
      } else if (button.dataset.action === 'delete') {
        if (!window.confirm('¿Desactivar el proveedor ' + proveedor.razon_social + '?'))
          return;
        try {
          await SurtiaApi.del('/proveedores/' + id);
          await load();
        } catch (error) {
          formError.textContent = error.message;
        }
      }
    });

    cancelButton.addEventListener('click', resetForm);
    document.getElementById('refresh').addEventListener('click', load);

    await load();
  })();
})();
