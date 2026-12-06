/* global window, document, SurtiaRms, SurtiaApi, Surtia */
(function () {
  'use strict';

  const { escapeHtml, money, icon } = Surtia;

  let productos = [];
  let unidades = [];
  let editingId = null;

  (async function init() {
    try {
      await SurtiaRms.init({ active: 'productos', title: 'Productos' });
    } catch {
      return;
    }

    const main = document.getElementById('main');
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Productos</h1>
          <p class="muted">Catálogo, precios, costos y stock mínimo (CA1).</p>
        </div>
        <button id="refresh" class="btn secondary" type="button">Actualizar</button>
      </div>

      <div class="split-layout">
        <div class="card">
          <h2>Listado</h2>
          <div id="tabla" class="table-wrap"></div>
        </div>

        <form id="form" class="card">
          <h2 id="form-title">Nuevo producto</h2>
          <div class="field"><label for="codigo">Código</label><input id="codigo" required maxlength="50" /></div>
          <div class="field"><label for="codigo_barras">Código de barras</label><input id="codigo_barras" maxlength="50" /></div>
          <div class="field"><label for="nombre">Nombre</label><input id="nombre" required maxlength="150" /></div>
          <div class="field">
            <label for="id_unidad">Unidad</label>
            <select id="id_unidad"></select>
          </div>
          <div class="field"><label for="costo">Costo</label><input id="costo" type="number" min="0" step="0.01" value="0" /></div>
          <div class="field"><label for="precio">Precio</label><input id="precio" type="number" min="0" step="0.01" required value="0" /></div>
          <div class="field"><label for="stock_minimo">Stock mínimo</label><input id="stock_minimo" type="number" min="0" step="0.001" value="0" /></div>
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

    function renderUnidadOptions() {
      document.getElementById('id_unidad').innerHTML = unidades
        .map((u) => `<option value="${u.id_unidad}">${escapeHtml(u.nombre)}</option>`)
        .join('');
    }

    function resetForm() {
      editingId = null;
      form.reset();
      document.getElementById('id_unidad').value = unidades[0]
        ? String(unidades[0].id_unidad)
        : '';
      document.getElementById('costo').value = '0';
      document.getElementById('precio').value = '0';
      document.getElementById('stock_minimo').value = '0';
      document.getElementById('activo').checked = true;
      document.getElementById('form-title').textContent = 'Nuevo producto';
      cancelButton.classList.add('hidden');
      formError.textContent = '';
    }

    function renderTable() {
      const container = document.getElementById('tabla');
      if (!productos.length) {
        container.innerHTML = '<p class="muted" style="padding:1rem">Sin productos.</p>';
        return;
      }
      container.innerHTML = `
        <table>
          <thead>
            <tr>
              <th>Código</th><th>Nombre</th>
              <th class="text-right">Costo</th><th class="text-right">Precio</th>
              <th class="text-right">Mín.</th><th>Estado</th><th></th>
            </tr>
          </thead>
          <tbody>
            ${productos
              .map(
                (p) => `
              <tr>
                <td>${escapeHtml(p.codigo)}</td>
                <td>${escapeHtml(p.nombre)}</td>
                <td class="text-right">${money(p.costo)}</td>
                <td class="text-right">${money(p.precio)}</td>
                <td class="text-right">${Number(p.stock_minimo)}</td>
                <td><span class="badge ${p.activo ? 'success' : 'danger'}">${p.activo ? 'Activo' : 'Inactivo'}</span></td>
                <td>
                  <div class="table-actions">
                    <button class="icon-btn" data-action="edit" data-id="${p.id_producto}" type="button" title="Editar">${icon('edit', 15)}</button>
                    <button class="icon-btn danger" data-action="delete" data-id="${p.id_producto}" type="button" title="Desactivar">${icon('trash', 15)}</button>
                  </div>
                </td>
              </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      `;
    }

    async function loadUnidades() {
      unidades = await SurtiaApi.get('/unidades');
      renderUnidadOptions();
    }

    async function load() {
      try {
        const params = new URLSearchParams(window.location.search);
        const term = (params.get('buscar') || '').trim().toLowerCase();
        const rows = await SurtiaApi.get('/productos');
        productos = term
          ? rows.filter((producto) =>
              [producto.codigo, producto.codigo_barras, producto.nombre]
                .filter(Boolean)
                .some((value) => String(value).toLowerCase().includes(term)),
            )
          : rows;
        renderTable();
      } catch (error) {
        formError.textContent = error.message;
      }
    }

    function startEdit(product) {
      editingId = product.id_producto;
      document.getElementById('codigo').value = product.codigo;
      document.getElementById('codigo_barras').value = product.codigo_barras || '';
      document.getElementById('nombre').value = product.nombre;
      document.getElementById('id_unidad').value = String(product.id_unidad);
      document.getElementById('costo').value = String(product.costo);
      document.getElementById('precio').value = String(product.precio);
      document.getElementById('stock_minimo').value = String(product.stock_minimo);
      document.getElementById('activo').checked = Boolean(product.activo);
      document.getElementById('form-title').textContent = 'Editar producto';
      cancelButton.classList.remove('hidden');
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      formError.textContent = '';
      const payload = {
        codigo: document.getElementById('codigo').value.trim(),
        codigo_barras: document.getElementById('codigo_barras').value.trim() || null,
        nombre: document.getElementById('nombre').value.trim(),
        id_unidad: Number(document.getElementById('id_unidad').value),
        costo: Number(document.getElementById('costo').value),
        precio: Number(document.getElementById('precio').value),
        stock_minimo: Number(document.getElementById('stock_minimo').value),
        activo: document.getElementById('activo').checked,
      };

      try {
        if (editingId) {
          await SurtiaApi.put('/productos/' + editingId, payload);
        } else {
          await SurtiaApi.post('/productos', payload);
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
      const product = productos.find((p) => Number(p.id_producto) === id);
      if (!product) return;

      if (button.dataset.action === 'edit') {
        startEdit(product);
      } else if (button.dataset.action === 'delete') {
        if (!window.confirm('¿Desactivar el producto ' + product.nombre + '?')) return;
        try {
          await SurtiaApi.del('/productos/' + id);
          await load();
        } catch (error) {
          formError.textContent = error.message;
        }
      }
    });

    cancelButton.addEventListener('click', resetForm);
    document.getElementById('refresh').addEventListener('click', load);

    try {
      await loadUnidades();
    } catch (error) {
      formError.textContent = error.message;
    }
    resetForm();
    await load();
  })();
})();
