/* global window, document, SurtiaRms, SurtiaApi, Surtia */
(function () {
  'use strict';

  const { escapeHtml, icon } = Surtia;

  let tiendas = [];
  let editingId = null;

  (async function init() {
    try {
      await SurtiaRms.init({ active: 'tiendas', title: 'Tiendas' });
    } catch {
      return;
    }

    const main = document.getElementById('main');
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Tiendas</h1>
          <p class="muted">Sedes de la empresa y su estado (HU-03).</p>
        </div>
        <button id="refresh" class="btn secondary" type="button">Actualizar</button>
      </div>

      <div class="split-layout">
        <div class="card">
          <h2>Listado</h2>
          <div id="tabla" class="table-wrap"></div>
        </div>

        <form id="form" class="card">
          <h2 id="form-title">Nueva tienda</h2>
          <div class="field"><label for="nombre">Nombre</label><input id="nombre" required maxlength="100" /></div>
          <div class="field"><label for="direccion">Dirección</label><input id="direccion" maxlength="200" /></div>
          <div class="field"><label for="telefono">Teléfono</label><input id="telefono" maxlength="20" /></div>
          <div class="field checkbox-grid">
            <label><input id="activo" type="checkbox" checked /> Activa</label>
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
      document.getElementById('form-title').textContent = 'Nueva tienda';
      cancelButton.classList.add('hidden');
      formError.textContent = '';
    }

    function renderTable() {
      const container = document.getElementById('tabla');
      if (!tiendas.length) {
        container.innerHTML = '<p class="muted" style="padding:1rem">Sin tiendas.</p>';
        return;
      }
      container.innerHTML = `
        <table>
          <thead>
            <tr><th>Nombre</th><th>Dirección</th><th>Teléfono</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            ${tiendas
              .map(
                (t) => `
              <tr>
                <td>${escapeHtml(t.nombre)}</td>
                <td>${escapeHtml(t.direccion || '—')}</td>
                <td>${escapeHtml(t.telefono || '—')}</td>
                <td><span class="badge ${t.activo ? 'success' : 'danger'}">${t.activo ? 'Activa' : 'Inactiva'}</span></td>
                <td>
                  <div class="table-actions">
                    <button class="icon-btn" data-action="edit" data-id="${t.id_tienda}" type="button" title="Editar">${icon('edit', 15)}</button>
                    <button class="icon-btn danger" data-action="delete" data-id="${t.id_tienda}" type="button" title="Desactivar">${icon('trash', 15)}</button>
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
        tiendas = await SurtiaApi.get('/tiendas');
        renderTable();
      } catch (error) {
        formError.textContent = error.message;
      }
    }

    function startEdit(tienda) {
      editingId = tienda.id_tienda;
      document.getElementById('nombre').value = tienda.nombre;
      document.getElementById('direccion').value = tienda.direccion || '';
      document.getElementById('telefono').value = tienda.telefono || '';
      document.getElementById('activo').checked = Boolean(tienda.activo);
      document.getElementById('form-title').textContent = 'Editar tienda';
      cancelButton.classList.remove('hidden');
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      formError.textContent = '';
      const payload = {
        nombre: document.getElementById('nombre').value.trim(),
        direccion: document.getElementById('direccion').value.trim() || null,
        telefono: document.getElementById('telefono').value.trim() || null,
        activo: document.getElementById('activo').checked,
      };

      try {
        if (editingId) {
          await SurtiaApi.put('/tiendas/' + editingId, payload);
        } else {
          await SurtiaApi.post('/tiendas', payload);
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
      const tienda = tiendas.find((t) => Number(t.id_tienda) === id);
      if (!tienda) return;

      if (button.dataset.action === 'edit') {
        startEdit(tienda);
      } else if (button.dataset.action === 'delete') {
        if (!window.confirm('¿Desactivar la tienda ' + tienda.nombre + '?')) return;
        try {
          await SurtiaApi.del('/tiendas/' + id);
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
