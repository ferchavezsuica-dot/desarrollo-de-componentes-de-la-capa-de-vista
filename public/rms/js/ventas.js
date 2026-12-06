/* global window, document, SurtiaRms, SurtiaApi, Surtia */
(function () {
  'use strict';

  const { escapeHtml, money } = Surtia;

  let user;
  let tiendaId = null;

  (async function init() {
    try {
      user = await SurtiaRms.init({ active: 'ventas', title: 'Ventas' });
    } catch {
      return;
    }

    const main = document.getElementById('main');
    const tiendas = user.tiendas || [];

    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Ventas</h1>
          <p class="muted">Ventas confirmadas desde POS.NET.</p>
        </div>
      </div>

      <div class="toolbar">
        <div class="field"><label for="tienda">Tienda</label><select id="tienda"></select></div>
        <div class="field"><label for="desde">Desde</label><input id="desde" type="date" /></div>
        <div class="field"><label for="hasta">Hasta</label><input id="hasta" type="date" /></div>
        <button id="filtrar" class="btn" type="button">Filtrar</button>
      </div>

      <div id="mensaje" class="error"></div>
      <div id="tabla" class="table-wrap"></div>
      <div id="ticket-box" class="mt"></div>
    `;

    const tiendaSelect = document.getElementById('tienda');
    const message = document.getElementById('mensaje');

    if (!tiendas.length) {
      document.getElementById('tabla').innerHTML =
        '<p class="muted" style="padding:1rem">No tienes tiendas asignadas.</p>';
      return;
    }

    tiendaSelect.innerHTML = tiendas
      .map((t) => `<option value="${t.id_tienda}">${escapeHtml(t.nombre)}</option>`)
      .join('');
    tiendaId = Number(tiendas[0].id_tienda);

    function renderRows(rows) {
      const container = document.getElementById('tabla');
      if (!rows.length) {
        container.innerHTML = '<p class="muted" style="padding:1rem">Sin ventas.</p>';
        return;
      }
      container.innerHTML = `
        <table>
          <thead>
            <tr>
              <th>Comprobante</th><th>Fecha</th><th>Usuario</th><th>Medio</th>
              <th class="text-right">Total</th><th>Estado</th><th></th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (row) => `
              <tr>
                <td>${escapeHtml(row.numero_comprobante)}</td>
                <td>${escapeHtml(row.fecha_hora)}</td>
                <td>${escapeHtml(row.usuario)}</td>
                <td>${escapeHtml(row.medio_pago)}</td>
                <td class="text-right">${money(row.total)}</td>
                <td><span class="badge ${row.estado === 'CONFIRMADA' ? 'success' : 'danger'}">${escapeHtml(row.estado)}</span></td>
                <td class="text-right">
                  <button class="btn secondary small" data-id="${row.id_venta}" type="button">Ver ticket</button>
                  ${
                    row.estado === 'CONFIRMADA'
                      ? `<button class="btn danger small" data-anular="${row.id_venta}" type="button">Anular</button>`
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
      message.textContent = '';
      const params = new URLSearchParams({ tienda_id: String(tiendaId) });
      const desde = document.getElementById('desde').value;
      const hasta = document.getElementById('hasta').value;
      if (desde) params.set('desde', desde);
      if (hasta) params.set('hasta', hasta);

      try {
        const rows = await SurtiaApi.get('/ventas?' + params.toString());
        renderRows(rows);
      } catch (error) {
        message.textContent = error.message;
      }
    }

    async function showTicket(id) {
      try {
        const sale = await SurtiaApi.get('/ventas/' + id + '/ticket');
        const box = document.getElementById('ticket-box');
        box.innerHTML = `
          <div class="card ticket-card">
            <div class="row spread no-print">
              <h2 style="margin:0">Comprobante ${escapeHtml(sale.numero_comprobante)}</h2>
              <div class="row">
                <button id="print-ticket" class="btn small" type="button">Imprimir</button>
              </div>
            </div>
            <div class="ticket-line"><span>Fecha</span><span>${escapeHtml(sale.fecha_hora)}</span></div>
            <div class="ticket-line"><span>Tienda</span><span>${escapeHtml(sale.tienda)}</span></div>
            <div class="ticket-line"><span>Usuario</span><span>${escapeHtml(sale.usuario)}</span></div>
            <div class="ticket-line"><span>Medio de pago</span><span>${escapeHtml(sale.medio_pago)}</span></div>
            <div class="ticket-line"><span>Estado</span><span>${escapeHtml(sale.estado)}</span></div>
            <div class="ticket-sep"></div>
            ${sale.detalle
              .map(
                (item) => `
              <div class="ticket-line">
                <span>${escapeHtml(item.nombre)} x ${item.cantidad}</span>
                <span>${money(item.subtotal)}</span>
              </div>`,
              )
              .join('')}
            <div class="ticket-sep"></div>
            <div class="ticket-line"><strong>Total</strong><strong>${money(sale.total)}</strong></div>
            ${
              sale.medio_pago === 'EFECTIVO'
                ? `<div class="ticket-line"><span>Efectivo</span><span>${money(
                    sale.monto_recibido,
                  )}</span></div>
                   <div class="ticket-line"><span>Vuelto</span><span>${money(
                     sale.vuelto,
                   )}</span></div>`
                : `<div class="ticket-line"><span>Importe</span><span>${money(
                    sale.total,
                  )}</span></div>`
            }
            <p style="text-align:center" class="small">Comprobante interno · No fiscal</p>
          </div>
        `;
        document.getElementById('print-ticket').addEventListener('click', () => {
          document.body.classList.add('printing-ticket');
          window.print();
          document.body.classList.remove('printing-ticket');
        });
        box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (error) {
        message.textContent = error.message;
      }
    }

    document.getElementById('tabla').addEventListener('click', async (event) => {
      const anularButton = event.target.closest('button[data-anular]');
      if (anularButton) {
        const id = Number(anularButton.dataset.anular);
        if (!window.confirm('¿Anular la venta #' + id + '? El stock será repuesto.')) {
          return;
        }
        try {
          await SurtiaApi.post('/ventas/' + id + '/anular');
          await load();
          await showTicket(id);
        } catch (error) {
          message.textContent = error.message;
        }
        return;
      }

      const button = event.target.closest('button[data-id]');
      if (!button) return;
      showTicket(Number(button.dataset.id));
    });

    tiendaSelect.addEventListener('change', () => {
      tiendaId = Number(tiendaSelect.value);
      load();
    });

    document.getElementById('filtrar').addEventListener('click', load);

    await load();
  })();
})();
