/* global window, document, SurtiaRms, SurtiaApi, Surtia */
(function () {
  'use strict';

  const { escapeHtml, money } = Surtia;

  let user;
  let tiendas = [];
  let proveedores = [];
  let productos = [];
  let tiendaId = null;
  let rowSeq = 0;

  (async function init() {
    try {
      user = await SurtiaRms.init({ active: 'compras', title: 'Compras' });
    } catch {
      return;
    }

    const main = document.getElementById('main');
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Compras</h1>
          <p class="muted">Reposición de stock con proveedores y lotes (MVP 2).</p>
        </div>
        <div class="row">
          <label class="small" for="tienda">Tienda</label>
          <select id="tienda" style="width:auto"></select>
          <button id="refresh" class="btn secondary" type="button">Actualizar</button>
        </div>
      </div>

      <div class="split-layout wide-form">
        <div class="card">
          <h2>Compras registradas</h2>
          <div id="tabla" class="table-wrap"></div>
          <div id="detalle" class="mt"></div>
        </div>

        <form id="form" class="card">
          <h2>Nueva compra</h2>
          <div class="field">
            <label for="id_proveedor">Proveedor</label>
            <select id="id_proveedor" required></select>
          </div>
          <div class="field">
            <label for="id_pedido">Vincular a pedido (opcional)</label>
            <select id="id_pedido"><option value="">Sin pedido</option></select>
            <div class="small muted mt">Si eliges un pedido, la compra lo marcará como RECIBIDO.</div>
          </div>
          <div class="field">
            <label>Productos</label>
            <div id="items"></div>
            <button id="add-item" class="btn secondary small mt" type="button">+ Agregar producto</button>
          </div>
          <div id="form-error" class="error"></div>
          <button class="btn" type="submit">Registrar compra</button>
        </form>
      </div>
    `;

    tiendas = user.tiendas || [];
    const tiendaSelect = document.getElementById('tienda');
    const proveedorSelect = document.getElementById('id_proveedor');
    const pedidoSelect = document.getElementById('id_pedido');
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
            `<option value="${p.id_producto}" data-costo="${p.costo}" data-codigo="${escapeHtml(
              p.codigo,
            )}">${escapeHtml(p.nombre)} (${escapeHtml(p.codigo)})</option>`,
        )
        .join('');
    }

    function addItemRow(prefill) {
      rowSeq += 1;
      const data = prefill || {};
      const row = document.createElement('div');
      row.className = 'compra-item';
      row.dataset.row = String(rowSeq);
      row.innerHTML = `
        <div class="field">
          <label>Producto</label>
          <select class="item-producto" required>${productOptions()}</select>
        </div>
        <div class="item-grid">
          <div class="field"><label>Cantidad</label><input class="item-cantidad" type="number" min="0.001" step="0.001" value="1" required /></div>
          <div class="field"><label>Costo unit.</label><input class="item-costo" type="number" min="0" step="0.01" value="0" required /></div>
        </div>
        <div class="item-grid">
          <div class="field"><label>Lote</label><input class="item-lote" maxlength="50" required /></div>
          <div class="field"><label>Vence</label><input class="item-vence" type="date" /></div>
        </div>
        <button class="btn danger small" data-remove="1" type="button">Quitar</button>
      `;
      itemsBox.appendChild(row);
      const productSelect = row.querySelector('.item-producto');
      if (productSelect.options.length) {
        if (data.idProducto) productSelect.value = String(data.idProducto);
        const option = productSelect.selectedOptions[0];
        row.querySelector('.item-costo').value =
          data.costo !== undefined ? data.costo : option.dataset.costo;
        row.querySelector('.item-cantidad').value = data.cantidad || 1;
        row.querySelector('.item-lote').value = data.lote || 'L-' + option.dataset.codigo;
      }
    }

    async function loadPedidos() {
      try {
        const rows = await SurtiaApi.get('/pedidos?tienda_id=' + tiendaId);
        const abiertos = rows.filter(
          (p) => p.estado === 'BORRADOR' || p.estado === 'ENVIADO',
        );
        pedidoSelect.innerHTML =
          '<option value="">Sin pedido</option>' +
          abiertos
            .map(
              (p) =>
                `<option value="${p.id_pedido}" data-proveedor="${p.id_proveedor}">#${p.id_pedido} · ${escapeHtml(
                  p.proveedor,
                )} · ${money(p.total_estimado)}</option>`,
            )
            .join('');
      } catch (error) {
        formError.textContent = error.message;
      }
    }

    function renderCompras(rows) {
      const container = document.getElementById('tabla');
      if (!rows.length) {
        container.innerHTML = '<p class="muted" style="padding:1rem">Sin compras.</p>';
        return;
      }
      container.innerHTML = `
        <table>
          <thead>
            <tr>
              <th>#</th><th>Fecha</th><th>Proveedor</th><th>Tienda</th>
              <th class="text-right">Total</th><th>Estado</th><th></th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (row) => `
              <tr>
                <td>${row.id_compra}</td>
                <td>${escapeHtml(row.fecha_hora)}</td>
                <td>${escapeHtml(row.proveedor)}</td>
                <td>${escapeHtml(row.tienda)}</td>
                <td class="text-right">${money(row.total)}</td>
                <td><span class="badge ${row.estado === 'REGISTRADA' ? 'success' : 'danger'}">${escapeHtml(row.estado)}</span></td>
                <td class="text-right">
                  <button class="btn secondary small" data-detail="${row.id_compra}" type="button">Ver</button>
                </td>
              </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      `;
    }

    async function loadCompras() {
      try {
        const rows = await SurtiaApi.get('/compras?tienda_id=' + tiendaId);
        renderCompras(rows);
      } catch (error) {
        formError.textContent = error.message;
      }
    }

    async function showDetail(id) {
      const box = document.getElementById('detalle');
      try {
        const compra = await SurtiaApi.get('/compras/' + id);
        box.innerHTML = `
          <div class="card">
            <div class="row spread">
              <h3 style="margin:0">Compra #${compra.id_compra}</h3>
              <strong>${money(compra.total)}</strong>
            </div>
            <p class="small muted">${escapeHtml(compra.proveedor)} · ${escapeHtml(compra.tienda)} · ${escapeHtml(compra.fecha_hora)}</p>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Producto</th><th>Lote</th><th class="text-right">Cant.</th><th class="text-right">Costo</th><th class="text-right">Subtotal</th></tr></thead>
                <tbody>
                  ${compra.detalle
                    .map(
                      (d) => `
                    <tr>
                      <td>${escapeHtml(d.nombre)}</td>
                      <td>${escapeHtml(d.codigo_lote)}</td>
                      <td class="text-right">${d.cantidad}</td>
                      <td class="text-right">${money(d.costo_unitario)}</td>
                      <td class="text-right">${money(d.subtotal)}</td>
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

    document.getElementById('tabla').addEventListener('click', (event) => {
      const button = event.target.closest('button[data-detail]');
      if (!button) return;
      showDetail(Number(button.dataset.detail));
    });

    itemsBox.addEventListener('change', (event) => {
      if (!event.target.classList.contains('item-producto')) return;
      const row = event.target.closest('.compra-item');
      const option = event.target.selectedOptions[0];
      row.querySelector('.item-costo').value = option.dataset.costo;
      row.querySelector('.item-lote').value = 'L-' + option.dataset.codigo;
    });

    itemsBox.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-remove]');
      if (!button) return;
      const rows = itemsBox.querySelectorAll('.compra-item');
      if (rows.length <= 1) return;
      button.closest('.compra-item').remove();
    });

    document.getElementById('add-item').addEventListener('click', () => addItemRow());

    pedidoSelect.addEventListener('change', async () => {
      const id = Number(pedidoSelect.value);
      if (!id) return;
      try {
        const pedido = await SurtiaApi.get('/pedidos/' + id);
        proveedorSelect.value = String(pedido.id_proveedor);
        itemsBox.innerHTML = '';
        for (const item of pedido.detalle) {
          addItemRow({
            idProducto: item.id_producto,
            cantidad: item.cantidad,
            costo: item.costo_unitario_estimado,
            lote: 'L-' + item.codigo,
          });
        }
      } catch (error) {
        formError.textContent = error.message;
      }
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      formError.textContent = '';

      const items = [...itemsBox.querySelectorAll('.compra-item')].map((row) => {
        const vence = row.querySelector('.item-vence').value;
        return {
          id_producto: Number(row.querySelector('.item-producto').value),
          cantidad: Number(row.querySelector('.item-cantidad').value),
          costo_unitario: Number(row.querySelector('.item-costo').value),
          codigo_lote: row.querySelector('.item-lote').value.trim(),
          fecha_vencimiento: vence || undefined,
        };
      });

      try {
        await SurtiaApi.post('/compras', {
          id_proveedor: Number(proveedorSelect.value),
          tienda_id: tiendaId,
          id_pedido: pedidoSelect.value ? Number(pedidoSelect.value) : undefined,
          items,
        });
        itemsBox.innerHTML = '';
        addItemRow();
        await Promise.all([loadCompras(), loadPedidos()]);
        formError.className = 'success-text';
        formError.textContent = 'Compra registrada.';
      } catch (error) {
        formError.className = 'error';
        formError.textContent = error.message;
      }
    });

    tiendaSelect.addEventListener('change', () => {
      tiendaId = Number(tiendaSelect.value);
      document.getElementById('detalle').innerHTML = '';
      itemsBox.innerHTML = '';
      addItemRow();
      loadCompras();
      loadPedidos();
    });

    document.getElementById('refresh').addEventListener('click', loadCompras);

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
      await Promise.all([loadCompras(), loadPedidos()]);
    } catch (error) {
      formError.textContent = error.message;
    }
  })();
})();
