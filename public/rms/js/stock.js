/* global document, SurtiaRms, SurtiaApi, Surtia */
(function () {
  'use strict';

  const { escapeHtml } = Surtia;

  function daysUntil(value) {
    if (!value) return null;
    const target = new Date(`${String(value).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(target.getTime())) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((target - today) / 86_400_000);
  }

  let user;
  let tiendaId = null;
  let stockRows = [];
  let kardexRows = [];
  let busqueda = '';

  function productInitial(name) {
    return String(name || '?')
      .trim()
      .charAt(0)
      .toUpperCase();
  }

  (async function init() {
    try {
      user = await SurtiaRms.init({ active: 'stock', title: 'Stock / Kardex' });
    } catch {
      return;
    }

    const main = document.getElementById('main');
    const tiendas = user.tiendas || [];

    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Stock / Kardex</h1>
          <p class="muted">Stock actual y movimientos calculados desde las vistas.</p>
        </div>
        <div class="row">
          <label class="small" for="tienda">Tienda</label>
          <select id="tienda" style="width:auto"></select>
          <button id="refresh" class="btn secondary" type="button">Actualizar</button>
        </div>
      </div>

      <div class="split-layout">
        <div class="card">
          <h2>Stock actual</h2>
          <div id="stock-table" class="table-wrap"></div>
        </div>

        <form id="ajuste-form" class="card">
          <h2>Registrar ajuste</h2>
          <div class="field">
            <label for="motivo">Motivo</label>
            <select id="motivo">
              <option value="MERMA">MERMA</option>
              <option value="VENCIMIENTO">VENCIMIENTO</option>
              <option value="PERDIDA">PERDIDA</option>
              <option value="CORRECCION">CORRECCION</option>
            </select>
          </div>
          <div class="field">
            <label for="id_lote">Lote</label>
            <select id="id_lote"></select>
          </div>
          <div class="field">
            <label for="cantidad">Cantidad</label>
            <input id="cantidad" type="number" min="0.001" step="0.001" required />
          </div>
          <div class="field">
            <label for="tipo">Tipo</label>
            <select id="tipo">
              <option value="ENTRADA">ENTRADA</option>
              <option value="SALIDA">SALIDA</option>
            </select>
          </div>
          <div class="field">
            <label for="observacion">Observación</label>
            <input id="observacion" maxlength="255" />
          </div>
          <div id="ajuste-msg" class="error"></div>
          <button class="btn" type="submit">Registrar ajuste</button>
        </form>
      </div>

      <div class="card mt">
        <h2>Kardex (últimos 500 movimientos)</h2>
        <div id="kardex-table" class="table-wrap"></div>
      </div>
    `;

    const tiendaSelect = document.getElementById('tienda');
    const lotSelect = document.getElementById('id_lote');
    const ajusteForm = document.getElementById('ajuste-form');
    const ajusteMsg = document.getElementById('ajuste-msg');

    if (!tiendas.length) {
      document.getElementById('stock-table').innerHTML =
        '<p class="muted" style="padding:1rem">No tienes tiendas asignadas.</p>';
      return;
    }

    tiendaSelect.innerHTML = tiendas
      .map((t) => `<option value="${t.id_tienda}">${escapeHtml(t.nombre)}</option>`)
      .join('');
    tiendaId = Number(tiendas[0].id_tienda);
    busqueda = new URLSearchParams(window.location.search).get('buscar') || '';

    function filtrar(rows) {
      const term = busqueda.trim().toLowerCase();
      if (!term) return rows;
      return rows.filter((row) =>
        [row.codigo, row.nombre]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term)),
      );
    }

    function renderStock() {
      const container = document.getElementById('stock-table');
      const filtrados = filtrar(stockRows);
      if (!filtrados.length) {
        container.innerHTML = `<p class="muted" style="padding:1rem">${
          busqueda ? 'Sin resultados para la búsqueda.' : 'Sin stock registrado.'
        }</p>`;
        lotSelect.innerHTML = '';
        return;
      }

      container.innerHTML = `
        <table>
          <thead>
            <tr>
              <th>Producto</th><th>Lote</th><th>Vence</th>
              <th class="text-right">Cantidad</th><th class="text-right">Mínimo</th><th>Estado</th>
            </tr>
          </thead>
          <tbody>
            ${filtrados
              .map((row) => {
                const bajo = Number(row.cantidad) <= Number(row.stock_minimo);
                const dias = daysUntil(row.fecha_vencimiento);
                const estado =
                  dias !== null && dias < 0
                    ? { cls: 'danger', label: 'Vencido' }
                    : bajo
                      ? { cls: 'danger', label: 'Bajo' }
                      : { cls: 'success', label: 'OK' };
                return `
                <tr>
                  <td>
                    <div class="product-cell">
                      <span class="product-thumb sm">${
                        row.imagen_url
                          ? `<img src="${escapeHtml(row.imagen_url)}" alt="${escapeHtml(row.nombre)}" />`
                          : escapeHtml(productInitial(row.nombre))
                      }</span>
                      <div>
                        <strong>${escapeHtml(row.nombre)}</strong>
                        <span>${escapeHtml(row.codigo)}</span>
                      </div>
                    </div>
                  </td>
                  <td>${escapeHtml(row.codigo_lote)}</td>
                  <td>${row.fecha_vencimiento ? escapeHtml(row.fecha_vencimiento) : '—'}</td>
                  <td class="text-right">${Number(row.cantidad)}</td>
                  <td class="text-right">${Number(row.stock_minimo)}</td>
                  <td><span class="badge ${estado.cls}">${estado.label}</span></td>
                </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      `;

      lotSelect.innerHTML = filtrados
        .map(
          (row) =>
            `<option value="${row.id_lote}">${escapeHtml(row.nombre)} · ${escapeHtml(
              row.codigo_lote,
            )} (disp. ${Number(row.cantidad)})</option>`,
        )
        .join('');
    }

    function renderKardex(rows) {
      const container = document.getElementById('kardex-table');
      const filtrados = filtrar(rows);
      if (!filtrados.length) {
        container.innerHTML = `<p class="muted" style="padding:1rem">${
          busqueda ? 'Sin resultados para la búsqueda.' : 'Sin movimientos.'
        }</p>`;
        return;
      }
      container.innerHTML = `
        <table>
          <thead>
            <tr>
              <th>Fecha</th><th>Origen</th><th>Producto</th><th>Lote</th>
              <th>Tipo</th><th class="text-right">Cantidad</th><th>Documento</th>
            </tr>
          </thead>
          <tbody>
            ${filtrados
              .map(
                (row) => `
              <tr>
                <td>${escapeHtml(row.fecha_hora)}</td>
                <td>${escapeHtml(row.origen)}</td>
                <td>
                  <div class="product-cell">
                    <span class="product-thumb sm">${
                      row.imagen_url
                        ? `<img src="${escapeHtml(row.imagen_url)}" alt="${escapeHtml(row.nombre)}" />`
                        : escapeHtml(productInitial(row.nombre))
                    }</span>
                    <strong>${escapeHtml(row.nombre)}</strong>
                  </div>
                </td>
                <td>${escapeHtml(row.codigo_lote)}</td>
                <td><span class="badge ${row.tipo === 'ENTRADA' ? 'success' : 'danger'}">${escapeHtml(row.tipo)}</span></td>
                <td class="text-right">${Number(row.cantidad)}</td>
                <td>${escapeHtml(row.origen)} #${row.id_documento}</td>
              </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      `;
    }

    async function loadStock() {
      stockRows = await SurtiaApi.get('/stock?tienda_id=' + tiendaId);
      renderStock();
    }

    async function loadKardex() {
      kardexRows = await SurtiaApi.get('/stock/kardex?tienda_id=' + tiendaId);
      renderKardex(kardexRows);
    }

    async function loadAll() {
      ajusteMsg.textContent = '';
      try {
        await Promise.all([loadStock(), loadKardex()]);
      } catch (error) {
        ajusteMsg.textContent = error.message;
      }
    }

    tiendaSelect.addEventListener('change', () => {
      tiendaId = Number(tiendaSelect.value);
      loadAll();
    });

    document.getElementById('refresh').addEventListener('click', loadAll);

    window.addEventListener('surtia:product-search', (event) => {
      busqueda = event.detail && event.detail.q ? event.detail.q : '';
      renderStock();
      renderKardex(kardexRows);
    });

    ajusteForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      ajusteMsg.textContent = '';
      try {
        await SurtiaApi.post('/stock/ajustes', {
          tienda_id: tiendaId,
          motivo: document.getElementById('motivo').value,
          observacion: document.getElementById('observacion').value.trim() || undefined,
          items: [
            {
              id_lote: Number(document.getElementById('id_lote').value),
              cantidad: Number(document.getElementById('cantidad').value),
              tipo: document.getElementById('tipo').value,
            },
          ],
        });
        document.getElementById('cantidad').value = '';
        document.getElementById('observacion').value = '';
        ajusteMsg.textContent = 'Ajuste registrado.';
        ajusteMsg.className = 'success-text';
        await loadAll();
      } catch (error) {
        ajusteMsg.className = 'error';
        ajusteMsg.textContent = error.message;
      }
    });

    await loadAll();
  })();
})();
