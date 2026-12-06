/* global window, document, SurtiaRms, SurtiaApi, Surtia */
(function () {
  'use strict';

  const { escapeHtml, icon } = Surtia;

  let unidades = [];
  let editingId = null;

  (async function init() {
    try {
      await SurtiaRms.init({ active: 'unidades', title: 'Unidades' });
    } catch {
      return;
    }

    const main = document.getElementById('main');
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Unidades de medida</h1>
          <p class="muted">Unidades usadas por el catálogo de productos (HU-05).</p>
        </div>
        <button id="refresh" class="btn secondary" type="button">Actualizar</button>
      </div>

      <div class="split-layout">
        <div class="card">
          <h2>Listado</h2>
          <div id="tabla" class="table-wrap"></div>
        </div>

        <form id="form" class="card">
          <h2 id="form-title">Nueva unidad</h2>
          <div class="field"><label for="nombre">Nombre</label><input id="nombre" required maxlength="30" /></div>
          <div class="field"><label for="abreviatura">Abreviatura</label><input id="abreviatura" required maxlength="10" /></div>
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
      document.getElementById('form-title').textContent = 'Nueva unidad';
      cancelButton.classList.add('hidden');
      formError.textContent = '';
    }

    function renderTable() {
      const container = document.getElementById('tabla');
      if (!unidades.length) {
        container.innerHTML = '<p class="muted" style="padding:1rem">Sin unidades.</p>';
        return;
      }
      container.innerHTML = `
        <table>
          <thead>
            <tr><th>Nombre</th><th>Abreviatura</th><th></th></tr>
          </thead>
          <tbody>
            ${unidades
              .map(
                (u) => `
              <tr>
                <td>${escapeHtml(u.nombre)}</td>
                <td>${escapeHtml(u.abreviatura)}</td>
                <td>
                  <div class="table-actions">
                    <button class="icon-btn" data-action="edit" data-id="${u.id_unidad}" type="button" title="Editar">${icon('edit', 15)}</button>
                    <button class="icon-btn danger" data-action="delete" data-id="${u.id_unidad}" type="button" title="Eliminar">${icon('trash', 15)}</button>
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
        unidades = await SurtiaApi.get('/unidades');
        renderTable();
      } catch (error) {
        formError.textContent = error.message;
      }
    }

    function startEdit(unidad) {
      editingId = unidad.id_unidad;
      document.getElementById('nombre').value = unidad.nombre;
      document.getElementById('abreviatura').value = unidad.abreviatura;
      document.getElementById('form-title').textContent = 'Editar unidad';
      cancelButton.classList.remove('hidden');
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      formError.textContent = '';
      const payload = {
        nombre: document.getElementById('nombre').value.trim(),
        abreviatura: document.getElementById('abreviatura').value.trim(),
      };

      try {
        if (editingId) {
          await SurtiaApi.put('/unidades/' + editingId, payload);
        } else {
          await SurtiaApi.post('/unidades', payload);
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
      const unidad = unidades.find((u) => Number(u.id_unidad) === id);
      if (!unidad) return;

      if (button.dataset.action === 'edit') {
        startEdit(unidad);
      } else if (button.dataset.action === 'delete') {
        if (!window.confirm('¿Eliminar la unidad ' + unidad.nombre + '?')) return;
        try {
          await SurtiaApi.del('/unidades/' + id);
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
