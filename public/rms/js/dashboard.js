/* global document, SurtiaRms, SurtiaApi, Surtia */
(function () {
  'use strict';

  const { escapeHtml, money, icon } = Surtia;
  const MONTHS = [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sep',
    'oct',
    'nov',
    'dic',
  ];

  let user;
  let tiendas = [];
  let tiendaId = null;

  function ymd(date) {
    const pad = (value) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function daysUntil(value) {
    if (!value) return null;
    const target = new Date(`${String(value).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(target.getTime())) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((target - today) / 86_400_000);
  }

  function productInitial(name) {
    return String(name || '?')
      .trim()
      .charAt(0)
      .toUpperCase();
  }

  function estadoRow(row) {
    const cantidad = Number(row.cantidad) || 0;
    const minimo = Number(row.stock_minimo) || 0;
    const dias = daysUntil(row.fecha_vencimiento);
    if (dias !== null && dias < 0) return { cls: 'danger', label: 'Vencido' };
    if (cantidad <= minimo) return { cls: 'danger', label: 'Stock bajo' };
    if (dias !== null && dias <= 30) return { cls: 'warning', label: 'Por vencer' };
    return { cls: 'success', label: 'Óptimo' };
  }

  function buildChart(rows) {
    const days = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 6; i >= 0; i -= 1) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      days.push({
        key: ymd(date),
        label: `${date.getDate()} ${MONTHS[date.getMonth()]}`,
        entradas: 0,
        salidas: 0,
      });
    }
    const byKey = new Map(days.map((day) => [day.key, day]));
    for (const row of rows) {
      const key = String(row.fecha_hora || '').slice(0, 10);
      const day = byKey.get(key);
      if (!day) continue;
      const cantidad = Number(row.cantidad) || 0;
      if (row.tipo === 'ENTRADA') day.entradas += cantidad;
      else day.salidas += cantidad;
    }

    const max = Math.max(4, ...days.map((day) => Math.max(day.entradas, day.salidas)));
    const width = 760;
    const height = 250;
    const pad = { left: 44, right: 16, top: 16, bottom: 34 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    const groupW = plotW / days.length;
    const barW = Math.min(16, groupW * 0.24);
    const gap = 4;

    const grid = [0, 0.25, 0.5, 0.75, 1]
      .map((ratio) => {
        const y = pad.top + plotH * ratio;
        const value = Math.round(max * (1 - ratio));
        return `<line class="chart-grid-line" x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}"/>
          <text class="chart-axis-label" x="${pad.left - 8}" y="${y + 3}" text-anchor="end">${value}</text>`;
      })
      .join('');

    const bars = days
      .map((day, index) => {
        const center = pad.left + groupW * index + groupW / 2;
        const hEntradas = Math.max(2, (day.entradas / max) * plotH);
        const hSalidas = Math.max(2, (day.salidas / max) * plotH);
        const yEntradas = pad.top + plotH - hEntradas;
        const ySalidas = pad.top + plotH - hSalidas;
        return `<g>
          <rect class="chart-bar-navy" x="${center - barW - gap / 2}" y="${yEntradas}" width="${barW}" height="${hEntradas}" rx="2">
            <title>Entradas: ${day.entradas}</title>
          </rect>
          <rect class="chart-bar-teal" x="${center + gap / 2}" y="${ySalidas}" width="${barW}" height="${hSalidas}" rx="2">
            <title>Salidas: ${day.salidas}</title>
          </rect>
          <text class="chart-axis-label" x="${center}" y="${height - 12}" text-anchor="middle">${day.label}</text>
        </g>`;
      })
      .join('');

    return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Movimientos de stock de los últimos 7 días">
      ${grid}
      ${bars}
    </svg>`;
  }

  function renderInventory(rows) {
    const container = document.getElementById('inventario');
    if (!rows.length) {
      container.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon">${icon('box', 24)}</span>
          <strong>Sin inventario registrado</strong>
          <span class="small">Registra productos y compras para ver stock.</span>
        </div>`;
      return;
    }

    const ordered = [...rows]
      .map((row) => ({ ...row, estado: estadoRow(row) }))
      .sort((a, b) => {
        const order = { danger: 0, warning: 1, success: 2 };
        return order[a.estado.cls] - order[b.estado.cls];
      })
      .slice(0, 7);

    container.innerHTML = `
      <table class="inventory-table">
        <thead>
          <tr>
            <th>Producto</th><th>Lote</th><th>Vence</th>
            <th class="text-right">Stock</th><th class="text-right">Mínimo</th>
            <th>Estado</th><th></th>
          </tr>
        </thead>
        <tbody>
          ${ordered
            .map(
              (row) => `
            <tr>
              <td>
                <div class="product-cell">
                  <span class="product-thumb">${
                    row.imagen_url
                      ? `<img src="${escapeHtml(row.imagen_url)}" alt="${escapeHtml(row.nombre)}" />`
                      : escapeHtml(productInitial(row.nombre))
                  }</span>
                  <div>
                    <strong>${escapeHtml(row.nombre)}</strong>
                    <span>${escapeHtml(row.codigo || '—')}</span>
                  </div>
                </div>
              </td>
              <td>${escapeHtml(row.codigo_lote || '—')}</td>
              <td>${row.fecha_vencimiento ? escapeHtml(String(row.fecha_vencimiento).slice(0, 10)) : '—'}</td>
              <td class="text-right">${Number(row.cantidad)}</td>
              <td class="text-right">${Number(row.stock_minimo)}</td>
              <td><span class="badge ${row.estado.cls}">${row.estado.label}</span></td>
              <td>
                <div class="table-actions">
                  <a class="icon-btn" href="/rms/productos.html" title="Editar producto">${icon('edit', 15)}</a>
                  <a class="icon-btn" href="/rms/stock.html" title="Ver stock">${icon('eye', 15)}</a>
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
    if (!tiendaId) return;
    const hoy = ymd(new Date());
    const safe = (promise, fallback) => promise.catch(() => fallback);

    const [stock, bajo, ventas, pedidos, kardex] = await Promise.all([
      safe(SurtiaApi.get(`/stock?tienda_id=${tiendaId}`), []),
      safe(SurtiaApi.get(`/reportes/stock-bajo?tienda_id=${tiendaId}`), []),
      safe(
        SurtiaApi.get(`/reportes/ventas?tienda_id=${tiendaId}&desde=${hoy}&hasta=${hoy}`),
        { resumen: { total: 0, cantidad_ventas: 0 } },
      ),
      safe(SurtiaApi.get(`/pedidos?tienda_id=${tiendaId}`), []),
      safe(SurtiaApi.get(`/stock/kardex?tienda_id=${tiendaId}`), []),
    ]);

    const porVencer = stock.filter((row) => {
      const dias = daysUntil(row.fecha_vencimiento);
      return dias !== null && dias >= 0 && dias <= 30 && Number(row.cantidad) > 0;
    }).length;

    document.getElementById('kpi-ventas').textContent = money(
      ventas.resumen ? ventas.resumen.total : 0,
    );
    document.getElementById('kpi-ventas-sub').textContent = `${
      ventas.resumen ? ventas.resumen.cantidad_ventas : 0
    } ventas hoy`;
    document.getElementById('kpi-por-vencer').textContent = porVencer;
    document.getElementById('kpi-critico').textContent = bajo.length;
    document.getElementById('kpi-pedidos').textContent = pedidos.filter(
      (pedido) => pedido.estado === 'ENVIADO',
    ).length;

    document.getElementById('chart').innerHTML = buildChart(kardex);
    renderInventory(stock);
  }

  (async function init() {
    try {
      user = await SurtiaRms.init({ active: 'dashboard', title: 'Inicio' });
    } catch {
      return;
    }

    tiendas = user.tiendas || [];
    const main = document.getElementById('main');
    const tiendaActual = tiendas[0];

    main.innerHTML = `
      <div class="page-head">
        <div>
          <span class="eyebrow">${icon('home', 14)} Panel de control</span>
          <h1>Resumen de inventario</h1>
          <p>${escapeHtml(tiendaActual ? tiendaActual.nombre : 'Sin tienda asignada')} · vista general de ventas, stock y pedidos.</p>
        </div>
        <div class="row">
          <label class="small" for="tienda">Tienda</label>
          <select id="tienda" style="width:auto"></select>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div>
            <div class="kpi-label">Ventas del día</div>
            <div class="kpi-value" id="kpi-ventas">S/ 0.00</div>
            <div class="section-sub" id="kpi-ventas-sub">0 ventas hoy</div>
          </div>
          <span class="kpi-icon">${icon('wallet', 20)}</span>
        </div>
        <div class="kpi-card amber">
          <div>
            <div class="kpi-label">Productos por vencer</div>
            <div class="kpi-value" id="kpi-por-vencer">0</div>
            <div class="section-sub">próximos 30 días</div>
          </div>
          <span class="kpi-icon">${icon('calendar', 20)}</span>
        </div>
        <div class="kpi-card rose">
          <div>
            <div class="kpi-label">Stock crítico</div>
            <div class="kpi-value" id="kpi-critico">0</div>
            <div class="section-sub">lotes en o bajo el mínimo</div>
          </div>
          <span class="kpi-icon">${icon('alert', 20)}</span>
        </div>
        <div class="kpi-card teal">
          <div>
            <div class="kpi-label">Pedidos enviados</div>
            <div class="kpi-value" id="kpi-pedidos">0</div>
            <div class="section-sub">pendientes de recibir</div>
          </div>
          <span class="kpi-icon">${icon('clipboard', 20)}</span>
        </div>
      </div>

      <div class="card chart-card mb">
        <div class="section-head">
          <div>
            <h2>Tendencia de stock semanal</h2>
            <div class="section-sub">Entradas y salidas de los últimos 7 días</div>
          </div>
          <div class="chart-legend">
            <span><i class="legend-dot"></i> Entradas</span>
            <span><i class="legend-dot teal"></i> Salidas</span>
          </div>
        </div>
        <div id="chart" class="chart-wrap"></div>
      </div>

      <div class="card mb">
        <div class="section-head">
          <div>
            <h2>Inventario actualizado</h2>
            <div class="section-sub">${escapeHtml(tiendaActual ? tiendaActual.nombre : '')} · lotes y estados</div>
          </div>
          <a class="btn secondary small" href="/rms/stock.html">Ver todo</a>
        </div>
        <div id="inventario" class="table-wrap"></div>
      </div>

      <div class="card">
        <div class="section-head">
          <h2>Accesos rápidos</h2>
          <div class="store-pills">
            ${
              tiendas.length
                ? tiendas
                    .map(
                      (tienda) =>
                        `<span>${icon('store', 14)}${escapeHtml(tienda.nombre)}</span>`,
                    )
                    .join('')
                : '<span>Sin tiendas</span>'
            }
          </div>
        </div>
        <div class="quick-links">
          <a class="quick-link" href="/rms/productos.html">${icon('box', 17)} Productos</a>
          <a class="quick-link" href="/rms/stock.html">${icon('package', 17)} Stock</a>
          <a class="quick-link" href="/rms/ventas.html">${icon('receipt', 17)} Ventas</a>
          <a class="quick-link" href="/rms/compras.html">${icon('truck', 17)} Compras</a>
          <a class="quick-link" href="/rms/reportes.html">${icon('chart', 17)} Reportes</a>
          <a class="quick-link" href="/rms/caja.html">${icon('wallet', 17)} Caja</a>
          <a class="quick-link" href="/pos/">${icon('cart', 17)} Abrir POS</a>
          <a class="quick-link" href="/rms/usuarios.html">${icon('users', 17)} Usuarios</a>
        </div>
      </div>
    `;

    const tiendaSelect = document.getElementById('tienda');

    if (!tiendas.length) {
      document.getElementById('inventario').innerHTML =
        '<p class="muted" style="padding:1rem">No tienes tiendas asignadas.</p>';
      tiendaSelect.innerHTML = '<option>Sin tiendas</option>';
      tiendaSelect.disabled = true;
      return;
    }

    tiendaSelect.innerHTML = tiendas
      .map(
        (tienda) =>
          `<option value="${tienda.id_tienda}">${escapeHtml(tienda.nombre)}</option>`,
      )
      .join('');
    tiendaId = Number(tiendas[0].id_tienda);

    tiendaSelect.addEventListener('change', () => {
      tiendaId = Number(tiendaSelect.value);
      load();
    });

    await load();
  })();
})();
