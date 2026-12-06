/* global document, SurtiaRms, SurtiaApi, Surtia */
(function () {
  'use strict';

  const { escapeHtml, money } = Surtia;

  let user;
  let tiendaId = null;

  (async function init() {
    try {
      user = await SurtiaRms.init({ active: 'caja', title: 'Caja' });
    } catch {
      return;
    }

    const main = document.getElementById('main');
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Caja</h1>
          <p class="muted">Apertura, cierre y resumen de caja por tienda (MVP 2).</p>
        </div>
        <div class="row">
          <label class="small" for="tienda">Tienda</label>
          <select id="tienda" style="width:auto"></select>
          <button id="refresh" class="btn secondary" type="button">Actualizar</button>
        </div>
      </div>

      <div id="actual" class="mb"></div>

      <div class="card">
        <h2>Historial</h2>
        <div id="tabla" class="table-wrap"></div>
      </div>

      <div id="mensaje" class="error"></div>
    `;

    const tiendas = user.tiendas || [];
    const tiendaSelect = document.getElementById('tienda');
    const message = document.getElementById('mensaje');

    if (!tiendas.length) {
      document.getElementById('actual').innerHTML =
        '<div class="card"><p class="muted">No tienes tiendas asignadas.</p></div>';
      return;
    }

    tiendaSelect.innerHTML = tiendas
      .map((t) => `<option value="${t.id_tienda}">${escapeHtml(t.nombre)}</option>`)
      .join('');
    tiendaId = Number(tiendas[0].id_tienda);

    function renderActual(sesion) {
      const box = document.getElementById('actual');
      if (!sesion) {
        box.innerHTML = `
          <div class="card">
            <h2>Caja cerrada</h2>
            <p class="muted">No hay una sesión abierta en esta tienda.</p>
            <form id="abrir-form" class="row">
              <div class="field" style="max-width:220px">
                <label for="monto_inicial">Monto inicial</label>
                <input id="monto_inicial" type="number" min="0" step="0.01" value="0" />
              </div>
              <button class="btn" type="submit">Abrir caja</button>
            </form>
            <div id="abrir-error" class="error"></div>
          </div>
        `;
        const form = document.getElementById('abrir-form');
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const errorBox = document.getElementById('abrir-error');
          errorBox.textContent = '';
          try {
            await SurtiaApi.post('/caja/abrir', {
              tienda_id: tiendaId,
              monto_inicial: Number(document.getElementById('monto_inicial').value),
            });
            await loadAll();
          } catch (error) {
            errorBox.textContent = error.message;
          }
        });
        return;
      }

      box.innerHTML = `
        <div class="card">
          <div class="row spread">
            <h2 style="margin:0">Caja abierta #${sesion.id_caja_sesion}</h2>
            <span class="badge success">ABIERTA</span>
          </div>
          <p class="small muted">Apertura: ${escapeHtml(sesion.fecha_apertura)} · ${escapeHtml(sesion.usuario_apertura)}</p>
          <div class="grid-3">
            <div><span class="small muted">Monto inicial</span><div class="kpi">${money(sesion.monto_inicial)}</div></div>
            <div><span class="small muted">Ventas efectivo</span><div class="kpi">${money(sesion.ventas_efectivo)}</div></div>
            <div><span class="small muted">Efectivo esperado</span><div class="kpi">${money(sesion.efectivo_esperado)}</div></div>
          </div>
          <form id="cerrar-form" class="row mt">
            <div class="field" style="max-width:220px">
              <label for="monto_final">Monto final contado</label>
              <input id="monto_final" type="number" min="0" step="0.01" value="${sesion.efectivo_esperado}" />
            </div>
            <button class="btn" type="submit">Cerrar caja</button>
          </form>
          <div id="cerrar-error" class="error"></div>
        </div>
      `;

      const form = document.getElementById('cerrar-form');
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const errorBox = document.getElementById('cerrar-error');
        errorBox.textContent = '';
        try {
          await SurtiaApi.post('/caja/cerrar', {
            id_caja_sesion: sesion.id_caja_sesion,
            monto_final: Number(document.getElementById('monto_final').value),
          });
          await loadAll();
        } catch (error) {
          errorBox.textContent = error.message;
        }
      });
    }

    function renderHistorial(rows) {
      const container = document.getElementById('tabla');
      if (!rows.length) {
        container.innerHTML = '<p class="muted" style="padding:1rem">Sin sesiones.</p>';
        return;
      }
      container.innerHTML = `
        <table>
          <thead>
            <tr>
              <th>#</th><th>Apertura</th><th>Cierre</th>
              <th class="text-right">Inicial</th><th class="text-right">Ventas efectivo</th>
              <th class="text-right">Final</th><th class="text-right">Diferencia</th><th>Estado</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (row) => `
              <tr>
                <td>${row.id_caja_sesion}</td>
                <td>${escapeHtml(row.fecha_apertura)}</td>
                <td>${row.fecha_cierre ? escapeHtml(row.fecha_cierre) : '—'}</td>
                <td class="text-right">${money(row.monto_inicial)}</td>
                <td class="text-right">${money(row.ventas_efectivo)}</td>
                <td class="text-right">${row.monto_final === null ? '—' : money(row.monto_final)}</td>
                <td class="text-right">${row.diferencia === null ? '—' : money(row.diferencia)}</td>
                <td><span class="badge ${row.estado === 'ABIERTA' ? 'success' : 'danger'}">${escapeHtml(row.estado)}</span></td>
              </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      `;
    }

    async function loadAll() {
      message.textContent = '';
      try {
        const [actual, historial] = await Promise.all([
          SurtiaApi.get('/caja/actual?tienda_id=' + tiendaId),
          SurtiaApi.get('/caja?tienda_id=' + tiendaId),
        ]);
        renderActual(actual);
        renderHistorial(historial);
      } catch (error) {
        message.textContent = error.message;
      }
    }

    tiendaSelect.addEventListener('change', () => {
      tiendaId = Number(tiendaSelect.value);
      loadAll();
    });
    document.getElementById('refresh').addEventListener('click', loadAll);

    await loadAll();
  })();
})();
