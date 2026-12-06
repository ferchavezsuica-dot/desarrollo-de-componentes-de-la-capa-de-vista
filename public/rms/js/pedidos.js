/* global window, document, SurtiaRms, SurtiaApi, Surtia */
(function () {
  'use strict';

  const { escapeHtml, money } = Surtia;

  let user;
  let proveedores = [];
  let productos = [];
  let tiendaId = null;

  (async function init() {
    try {
      user = await SurtiaRms.init({ active: 'pedidos', title: 'Pedidos' });
    } catch {
      return;
    }

    const main = document.getElementById('main');
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Pedidos a proveedores</h1>
          <p class="muted">Solicitudes de compra y su estado (MVP 2).</p>
        </div>
        <div class="row">
          <label class="small" for="tienda">Tienda</label>
          <select id="tienda" style="width:auto"></select>
          <select id="estado" style="width:auto">
            <option value="">Todos</option>
            <option value="BORRADOR">BORRADOR</option>
            <option value="ENVIADO">ENVIADO</option>
            <option value="RECIBIDO">RECIBIDO</option>
            <option value="CANCELADO">CANCELADO</option>
          </select>
          <button id="refresh" class="btn secondary" type="button">Actualizar</button>
        </div>
      </div>

      <div class="split-layout wide-form">
        <div class="card">
          <h2>Pedidos</h2>
          <div id="tabla" class="table-wrap"></div>
          <div id="detalle" class="mt"></div>
        </div>

        <form id="form" class="card">
          <h2>Nuevo pedido</h2>
          <div class="field">
            <label for="id_proveedor">Proveedor</label>
            <select id="id_proveedor" required></select>
          </div>
          <div class="field">
            <label>Productos</label>
            <div id="items"></div>
            <button id="add-item" class="btn secondary small mt" type="button">+ Agregar producto</button>
          </div>
          <div class="field"><label for="observacion">Observación</label><input id="observacion" maxlength="255" /></div>
          <div id="form-error" class="error"></div>
          <button class="btn" type="submit">Crear pedido</button>
        </form>
      </div>
    `;

    const tiendas = user.tiendas || [];
    const tiendaSelect = document.getElementById('tienda');
    const estadoSelect = document.getElementById('estado');
    const proveedorSelect = document.getElementById('id_proveedor');
    const itemsBox = document.getElementById('items');
    const form = document.getElementById('form');
    const formError = document.getElementById('form-error');

    if (!tiendas.length) {
      document.getElementById('tabla').innerHTML =
        '<p class="muted" style="padding:1rem">No tienes tiendas asignadas.</p>';
      return;
    }

    tiendaSelect.innerHTML = tiendas
      .map((t) => `<option value="${t.id_tienda}">${escapeHtml(t.nombre)}</option>`)
      .join('');
    tiendaId = Number(tiendas[0].id_tienda);

    function productOptions() {
      return productos
        .filter((p) => p.activo)
        .map(
          (p) =>
            `<option value="${p.id_producto}" data-costo="${p.costo}">${escapeHtml(
              p.nombre,
            )} (${escapeHtml(p.codigo)})</option>`,
        )
        .join('');
    }

    function addItemRow() {
      const row = document.createElement('div');
      row.className = 'pedido-item';
      row.innerHTML = `
        <div class="field">
          <label>Producto</label>
          <select class="item-producto" required>${productOptions()}</select>
        </div>
        <div class="item-grid">
          <div class="field"><label>Cantidad</label><input class="item-cantidad" type="number" min="0.001" step="0.001" value="1" required /></div>
          <div class="field"><label>Costo est.</label><input class="item-costo" type="number" min="0" step="0.01" value="0" required /></div>
        </div>
        <button class="btn danger small" data-remove="1" type="button">Quitar</button>
      `;
      itemsBox.appendChild(row);
      const productSelect = row.querySelector('.item-producto');
      if (productSelect.options.length) {
        row.querySelector('.item-costo').value =
          productSelect.selectedOptions[0].dataset.costo;
      }
    }

    function renderPedidos(rows) {
      const container = document.getElementById('tabla');
      if (!rows.length) {
        container.innerHTML = '<p class="muted" style="padding:1rem">Sin pedidos.</p>';
        return;
      }
      container.innerHTML = `
        <table>
          <thead>
            <tr>
              <th>#</th><th>Fecha</th><th>Proveedor</th><th class="text-right">Estimado</th>
              <th>Estado</th><th></th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (row) => `
              <tr>
                <td>${row.id_pedido}</td>
                <td>${escapeHtml(row.fecha_hora)}</td>
                <td>${escapeHtml(row.proveedor)}</td>
                <td class="text-right">${money(row.total_estimado)}</td>
                <td><span class="badge ${row.estado === 'RECIBIDO' ? 'success' : row.estado === 'CANCELADO' ? 'danger' : 'warning'}">${escapeHtml(row.estado)}</span></td>
                <td class="text-right">
                  <button class="btn secondary small" data-detail="${row.id_pedido}" type="button">Ver</button>
                  ${
                    row.estado === 'BORRADOR'
                      ? `<button class="btn small" data-estado="ENVIADO" data-id="${row.id_pedido}" type="button">Enviar</button>`
                      : ''
                  }
                  ${
                    row.estado === 'BORRADOR' || row.estado === 'ENVIADO'
                      ? `<button class="btn danger small" data-estado="CANCELADO" data-id="${row.id_pedido}" type="button">Cancelar</button>`
                      : ''
                  }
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
        const params = new URLSearchParams({ tienda_id: String(tiendaId) });
        if (estadoSelect.value) params.set('estado', estadoSelect.value);
        const rows = await SurtiaApi.get('/pedidos?' + params.toString());
        renderPedidos(rows);
      } catch (error) {
        formError.textContent = error.message;
      }
    }

    async function showDetail(id) {
      const box = document.getElementById('detalle');
      try {
        const pedido = await SurtiaApi.get('/pedidos/' + id);
        box.innerHTML = `
          <div class="card">
            <div class="row spread">
              <h3 style="margin:0">Pedido #${pedido.id_pedido}</h3>
              <strong>${money(pedido.total_estimado)}</strong>
            </div>
            <p class="small muted">${escapeHtml(pedido.proveedor)} · ${escapeHtml(pedido.tienda)} · ${escapeHtml(pedido.estado)}</p>
            ${pedido.observacion ? `<p class="small">${escapeHtml(pedido.observacion)}</p>` : ''}
            <div class="table-wrap">
              <table>
                <thead><tr><th>Producto</th><th class="text-right">Cant.</th><th class="text-right">Costo est.</th><th class="text-right">Subtotal</th></tr></thead>
                <tbody>
                  ${pedido.detalle
                    .map(
                      (d) => `
                    <tr>
                      <td>${escapeHtml(d.nombre)}</td>
                      <td class="text-right">${d.cantidad}</td>
                      <td class="text-right">${money(d.costo_unitario_estimado)}</td>
                      <td class="text-right">${money(d.subtotal_estimado)}</td>
                    </tr>`,
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
      } catch (error) {
        formError.textContent = error.message;
      }
    }

    document.getElementById('tabla').addEventListener('click', async (event) => {
      const detailButton = event.target.closest('button[data-detail]');
      if (detailButton) {
        showDetail(Number(detailButton.dataset.detail));
        return;
      }

      const stateButton = event.target.closest('button[data-estado]');
      if (!stateButton) return;
      const estado = stateButton.dataset.estado;
      if (!window.confirm(`¿Cambiar el pedido a ${estado}?`)) return;
      try {
        await SurtiaApi.patch('/pedidos/' + stateButton.dataset.id + '/estado', {
          estado,
        });
        await load();
        document.getElementById('detalle').innerHTML = '';
      } catch (error) {
        formError.textContent = error.message;
      }
    });

    itemsBox.addEventListener('change', (event) => {
      if (!event.target.classList.contains('item-producto')) return;
      const row = event.target.closest('.pedido-item');
      row.querySelector('.item-costo').value =
        event.target.selectedOptions[0].dataset.costo;
    });

    itemsBox.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-remove]');
      if (!button) return;
      if (itemsBox.querySelectorAll('.pedido-item').length <= 1) return;
      button.closest('.pedido-item').remove();
    });

    document.getElementById('add-item').addEventListener('click', addItemRow);

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      formError.textContent = '';

      const items = [...itemsBox.querySelectorAll('.pedido-item')].map((row) => ({
        id_producto: Number(row.querySelector('.item-producto').value),
        cantidad: Number(row.querySelector('.item-cantidad').value),
        costo_unitario_estimado: Number(row.querySelector('.item-costo').value),
      }));

      try {
        await SurtiaApi.post('/pedidos', {
          id_proveedor: Number(proveedorSelect.value),
          tienda_id: tiendaId,
          observacion: document.getElementById('observacion').value.trim() || undefined,
          items,
        });
        itemsBox.innerHTML = '';
        addItemRow();
        document.getElementById('observacion').value = '';
        await load();
        formError.className = 'success-text';
        formError.textContent = 'Pedido creado.';
      } catch (error) {
        formError.className = 'error';
        formError.textContent = error.message;
      }
    });

    tiendaSelect.addEventListener('change', () => {
      tiendaId = Number(tiendaSelect.value);
      document.getElementById('detalle').innerHTML = '';
      load();
    });
    estadoSelect.addEventListener('change', load);
    document.getElementById('refresh').addEventListener('click', load);

    try {
      [proveedores, productos] = await Promise.all([
        SurtiaApi.get('/proveedores'),
        SurtiaApi.get('/productos'),
      ]);
      proveedorSelect.innerHTML = proveedores
        .filter((p) => p.activo)
        .map(
          (p) =>
            `<option value="${p.id_proveedor}">${escapeHtml(p.razon_social)}</option>`,
        )
        .join('');
      addItemRow();
      await load();
    } catch (error) {
      formError.textContent = error.message;
    }
  })();
})();
