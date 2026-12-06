/* global document, SurtiaRms, SurtiaApi, Surtia */
(function () {
  'use strict';

  const { escapeHtml, money, icon } = Surtia;

  let user;
  let tiendaId = null;

  (async function init() {
    try {
      user = await SurtiaRms.init({ active: 'reportes', title: 'Reportes' });
    } catch {
      return;
    }

    const main = document.getElementById('main');
    const tiendas = user.tiendas || [];

    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Reportes</h1>
          <p class="muted">Ventas por periodo/tienda y stock bajo (solo Administrador).</p>
        </div>
      </div>

      <div class="toolbar">
        <div class="field"><label for="tienda">Tienda</label><select id="tienda"></select></div>
        <div class="field"><label for="desde">Desde</label><input id="desde" type="date" /></div>
        <div class="field"><label for="hasta">Hasta</label><input id="hasta" type="date" /></div>
        <button id="generar" class="btn" type="button">Generar</button>
      </div>

      <div id="mensaje" class="error"></div>
      <div id="resumen" class="kpi-grid"></div>

      <div class="card mb">
        <h2>Ventas por día</h2>
        <div id="por-dia" class="table-wrap"></div>
      </div>

      <div class="card mb">
        <h2>Ventas por medio de pago</h2>
        <div id="por-medio" class="table-wrap"></div>
      </div>

      <div class="card">
        <h2>Stock bajo</h2>
        <div id="stock-bajo" class="table-wrap"></div>
      </div>
    `;

    const tiendaSelect = document.getElementById('tienda');
    const message = document.getElementById('mensaje');

    if (!tiendas.length) {
      message.textContent = 'No tienes tiendas asignadas.';
      return;
    }

    tiendaSelect.innerHTML = tiendas
      .map((t) => `<option value="${t.id_tienda}">${escapeHtml(t.nombre)}</option>`)
      .join('');
    tiendaId = Number(tiendas[0].id_tienda);

    function tableFromRows(containerId, headers, rows, mapper) {
      const container = document.getElementById(containerId);
      if (!rows.length) {
        container.innerHTML = '<p class="muted" style="padding:1rem">Sin datos.</p>';
        return;
      }
      container.innerHTML = `
        <table>
          <thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
          <tbody>
            ${rows.map((row) => `<tr>${mapper(row)}</tr>`).join('')}
          </tbody>
        </table>
      `;
    }

    async function load() {
      message.textContent = '';
      const params = new URLSearchParams({ tienda_id: String(tiendaId) });
      const desde = document.getElementById('desde').value;
      const hasta = document.getElementById('hasta').value;
      if (desde) params.set('desde', desde);
      if (hasta) params.set('hasta', hasta);

      try {
        const [reporte, stockBajo] = await Promise.all([
          SurtiaApi.get('/reportes/ventas?' + params.toString()),
          SurtiaApi.get('/reportes/stock-bajo?tienda_id=' + tiendaId),
        ]);

        document.getElementById('resumen').innerHTML = `
          <div class="kpi-card">
            <div><div class="kpi-label">Ventas</div><div class="kpi-value">${reporte.resumen.cantidad_ventas}</div><div class="section-sub">comprobantes emitidos</div></div>
            <span class="kpi-icon">${icon('receipt', 20)}</span>
          </div>
          <div class="kpi-card teal">
            <div><div class="kpi-label">Total vendido</div><div class="kpi-value">${money(reporte.resumen.total)}</div><div class="section-sub">periodo seleccionado</div></div>
            <span class="kpi-icon">${icon('wallet', 20)}</span>
          </div>
          <div class="kpi-card rose">
            <div><div class="kpi-label">Stock bajo</div><div class="kpi-value">${stockBajo.length}</div><div class="section-sub">lotes en o bajo el mínimo</div></div>
            <span class="kpi-icon">${icon('alert', 20)}</span>
          </div>
        `;

        tableFromRows(
          'por-dia',
          ['Día', 'Ventas', 'Total'],
          reporte.por_dia,
          (row) =>
            `<td>${escapeHtml(row.dia)}</td><td>${row.cantidad_ventas}</td><td class="text-right">${money(row.total)}</td>`,
        );

        tableFromRows(
          'por-medio',
          ['Medio de pago', 'Ventas', 'Total'],
          reporte.por_medio_pago,
          (row) =>
            `<td>${escapeHtml(row.medio_pago)}</td><td>${row.cantidad_ventas}</td><td class="text-right">${money(row.total)}</td>`,
        );

        tableFromRows(
          'stock-bajo',
          ['Producto', 'Lote', 'Cantidad', 'Mínimo'],
          stockBajo,
          (row) =>
            `<td>${escapeHtml(row.nombre)}</td><td>${escapeHtml(row.id_lote)}</td><td class="text-right">${row.cantidad}</td><td class="text-right">${row.stock_minimo}</td>`,
        );
      } catch (error) {
        message.textContent = error.message;
      }
    }

    tiendaSelect.addEventListener('change', () => {
      tiendaId = Number(tiendaSelect.value);
      load();
    });
    document.getElementById('generar').addEventListener('click', load);

    await load();
  })();
})();
