/* global window, document, URL, SurtiaRms, SurtiaApi, Surtia */
(function () {
  'use strict';

  const { escapeHtml, money, icon } = Surtia;

  let user;
  let productos = [];
  let unidades = [];
  let tiendas = [];
  let busqueda = '';
  let busquedaInicialLeida = false;
  let editingId = null;
  let imagenFile = null;
  let imagenUrl = null;

  function productInitial(name) {
    return String(name || '?')
      .trim()
      .charAt(0)
      .toUpperCase();
  }

  (async function init() {
    try {
      user = await SurtiaRms.init({ active: 'productos', title: 'Productos' });
    } catch {
      return;
    }

    tiendas = user.tiendas || [];
    const main = document.getElementById('main');
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Productos</h1>
          <p class="muted">Catálogo, precios, costos, stock mínimo e imágenes.</p>
        </div>
        <button id="refresh" class="btn secondary" type="button">Actualizar</button>
      </div>

      <div class="split-layout">
        <div class="card">
          <div class="section-head">
            <h2>Listado</h2>
            <span id="productos-count" class="section-sub"></span>
          </div>
          <div id="tabla" class="table-wrap"></div>
        </div>

        <form id="form" class="card">
          <h2 id="form-title">Nuevo producto</h2>
          <div class="field"><label for="codigo">Código</label><input id="codigo" required maxlength="50" /></div>
          <div class="field"><label for="codigo_barras">Código de barras</label><input id="codigo_barras" maxlength="50" /></div>
          <div class="field"><label for="nombre">Nombre</label><input id="nombre" required maxlength="150" /></div>
          <div class="field">
            <label>Imagen</label>
            <div class="file-input">
              <input id="imagen" class="file-input-native" type="file" accept="image/jpeg,image/png,image/webp" />
              <label for="imagen" class="btn secondary small">Seleccionar imagen</label>
              <span id="imagen-name" class="small muted">Ningún archivo seleccionado</span>
            </div>
            <div id="imagen-preview" class="image-preview hidden"></div>
            <button id="quitar-imagen" class="btn secondary small mt hidden" type="button">Quitar imagen</button>
          </div>
          <div class="field">
            <label for="id_unidad">Unidad</label>
            <select id="id_unidad"></select>
          </div>
          <div class="field"><label for="costo">Costo</label><input id="costo" type="number" min="0" step="0.01" value="0" /></div>
          <div class="field"><label for="precio">Precio</label><input id="precio" type="number" min="0" step="0.01" required value="0" /></div>
          <div class="field"><label for="stock_minimo">Stock mínimo</label><input id="stock_minimo" type="number" min="0" step="0.001" value="0" /></div>

          <div id="stock-inicial-section">
            <div class="field">
              <label>Tiendas y stock inicial</label>
              <div id="stock-inicial" class="stock-inicial"></div>
              <div class="small muted">Selecciona al menos una tienda e ingresa su cantidad inicial.</div>
            </div>
          </div>
          <div id="edit-stock-note" class="alert mt hidden">
            El stock se administra desde <a href="/rms/stock.html">Stock / Kardex</a> y las compras.
          </div>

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
    const imagenInput = document.getElementById('imagen');
    const imagenName = document.getElementById('imagen-name');
    const imagenPreview = document.getElementById('imagen-preview');
    const quitarImagenButton = document.getElementById('quitar-imagen');
    const stockSection = document.getElementById('stock-inicial-section');
    const editStockNote = document.getElementById('edit-stock-note');
    const stockContainer = document.getElementById('stock-inicial');

    function renderUnidadOptions() {
      document.getElementById('id_unidad').innerHTML = unidades
        .map((u) => `<option value="${u.id_unidad}">${escapeHtml(u.nombre)}</option>`)
        .join('');
    }

    function renderStockInicial() {
      if (!tiendas.length) {
        stockContainer.innerHTML =
          '<div class="alert danger">No tienes tiendas asignadas. Contacta al administrador.</div>';
        return;
      }
      stockContainer.innerHTML = tiendas
        .map(
          (tienda) => `
          <div class="store-stock-row" data-id="${tienda.id_tienda}">
            <label class="store-check-label">
              <input type="checkbox" class="store-check" />
              <span>${escapeHtml(tienda.nombre)}</span>
            </label>
            <div class="store-fields">
              <input class="store-qty" type="number" min="0.001" step="0.001" placeholder="Cantidad" disabled />
              <input class="store-lote" maxlength="50" placeholder="Lote" disabled />
              <input class="store-vence" type="date" disabled />
            </div>
          </div>`,
        )
        .join('');
    }

    function renderImagenPreview(url) {
      if (!url) {
        imagenPreview.innerHTML = '';
        imagenPreview.classList.add('hidden');
        quitarImagenButton.classList.add('hidden');
        return;
      }
      imagenPreview.innerHTML = `<img src="${escapeHtml(url)}" alt="Imagen del producto" />`;
      imagenPreview.classList.remove('hidden');
      quitarImagenButton.classList.remove('hidden');
    }

    function limpiarImagen() {
      imagenFile = null;
      imagenUrl = null;
      imagenInput.value = '';
      imagenName.textContent = 'Ningún archivo seleccionado';
      renderImagenPreview(null);
    }

    function limpiarBusqueda() {
      busqueda = '';
      const globalSearch = document.getElementById('global-search');
      if (globalSearch) globalSearch.value = '';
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
      stockSection.classList.remove('hidden');
      editStockNote.classList.add('hidden');
      limpiarImagen();
      renderStockInicial();
      limpiarBusqueda();
      formError.textContent = '';
    }

    function renderTable() {
      const container = document.getElementById('tabla');
      const term = busqueda.trim().toLowerCase();
      const filtrados = term
        ? productos.filter((producto) =>
            [producto.codigo, producto.codigo_barras, producto.nombre]
              .filter(Boolean)
              .some((value) => String(value).toLowerCase().includes(term)),
          )
        : productos;

      document.getElementById('productos-count').textContent =
        term && filtrados.length !== productos.length
          ? `${filtrados.length} de ${productos.length}`
          : `${productos.length} productos`;

      if (!filtrados.length) {
        container.innerHTML =
          '<div class="empty-state"><strong>Sin productos</strong><span class="small">Prueba con otro código o nombre.</span></div>';
        return;
      }

      container.innerHTML = `
        <table>
          <thead>
            <tr>
              <th>Código</th><th>Producto</th>
              <th class="text-right">Costo</th><th class="text-right">Precio</th>
              <th class="text-right">Mín.</th><th>Estado</th><th></th>
            </tr>
          </thead>
          <tbody>
            ${filtrados
              .map(
                (p) => `
              <tr>
                <td>${escapeHtml(p.codigo)}</td>
                <td>
                  <div class="product-cell">
                    <span class="product-thumb">${
                      p.imagen_url
                        ? `<img src="${escapeHtml(p.imagen_url)}" alt="${escapeHtml(p.nombre)}" />`
                        : escapeHtml(productInitial(p.nombre))
                    }</span>
                    <div>
                      <strong>${escapeHtml(p.nombre)}</strong>
                      <span>${escapeHtml(p.tiendas || 'Sin stock en tiendas')}</span>
                    </div>
                  </div>
                </td>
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
        const rows = await SurtiaApi.get('/productos');
        productos = rows;

        if (!busquedaInicialLeida) {
          const params = new URLSearchParams(window.location.search);
          const term = (params.get('buscar') || '').trim();
          if (term) {
            busqueda = term;
            const globalSearch = document.getElementById('global-search');
            if (globalSearch) globalSearch.value = term;
          }
          busquedaInicialLeida = true;
        }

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
      stockSection.classList.add('hidden');
      editStockNote.classList.remove('hidden');
      imagenFile = null;
      imagenUrl = product.imagen_url || null;
      imagenName.textContent = imagenUrl
        ? 'Imagen actual'
        : 'Ningún archivo seleccionado';
      renderImagenPreview(imagenUrl);
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function collectStockInicial() {
      const items = [];
      const codigo = document.getElementById('codigo').value.trim();

      for (const row of stockContainer.querySelectorAll('.store-stock-row')) {
        const check = row.querySelector('.store-check');
        if (!check.checked) continue;

        const cantidad = Number(row.querySelector('.store-qty').value);
        if (!Number.isFinite(cantidad) || cantidad <= 0) {
          formError.textContent =
            'Ingresa una cantidad inicial mayor a 0 en cada tienda seleccionada.';
          return null;
        }

        const lote = row.querySelector('.store-lote').value.trim();
        const vence = row.querySelector('.store-vence').value;
        items.push({
          id_tienda: Number(row.dataset.id),
          cantidad,
          codigo_lote: lote || `INICIAL-${codigo}`,
          fecha_vencimiento: vence || undefined,
        });
      }

      if (items.length === 0) {
        formError.textContent = 'Selecciona al menos una tienda para el stock inicial.';
        return null;
      }
      return items;
    }

    stockContainer.addEventListener('change', (event) => {
      if (!event.target.classList.contains('store-check')) return;
      const row = event.target.closest('.store-stock-row');
      const checked = event.target.checked;
      for (const input of row.querySelectorAll('input:not(.store-check)')) {
        input.disabled = !checked;
      }
      if (checked) row.querySelector('.store-qty').focus();
    });

    imagenInput.addEventListener('change', () => {
      const file = imagenInput.files && imagenInput.files[0];
      if (!file) return;
      imagenFile = file;
      imagenUrl = null;
      imagenName.textContent = file.name;
      renderImagenPreview(URL.createObjectURL(file));
    });

    quitarImagenButton.addEventListener('click', () => {
      limpiarImagen();
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      formError.textContent = '';
      let stockInicial = [];

      if (!editingId) {
        stockInicial = collectStockInicial();
        if (!stockInicial) return;
      }

      try {
        let finalImageUrl = imagenUrl;
        if (imagenFile) {
          const formData = new FormData();
          formData.append('archivo', imagenFile);
          const uploaded = await SurtiaApi.upload('/uploads/productos', formData);
          finalImageUrl = uploaded.url;
        }

        const payload = {
          codigo: document.getElementById('codigo').value.trim(),
          codigo_barras: document.getElementById('codigo_barras').value.trim() || null,
          nombre: document.getElementById('nombre').value.trim(),
          id_unidad: Number(document.getElementById('id_unidad').value),
          costo: Number(document.getElementById('costo').value),
          precio: Number(document.getElementById('precio').value),
          stock_minimo: Number(document.getElementById('stock_minimo').value),
          imagen_url: finalImageUrl || null,
          activo: document.getElementById('activo').checked,
        };

        if (editingId) {
          await SurtiaApi.put('/productos/' + editingId, payload);
        } else {
          await SurtiaApi.post('/productos', { ...payload, stock_inicial: stockInicial });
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

    window.addEventListener('surtia:product-search', (event) => {
      busqueda = event.detail && event.detail.q ? event.detail.q : '';
      renderTable();
    });

    cancelButton.addEventListener('click', resetForm);
    document.getElementById('refresh').addEventListener('click', load);

    try {
      await loadUnidades();
    } catch (error) {
      formError.textContent = error.message;
    }
    renderStockInicial();
    resetForm();
    await load();
  })();
})();
