/* global window, document, SurtiaApi, Surtia */
(function () {
  'use strict';

  const { escapeHtml, money, icon } = Surtia;

  const state = {
    user: null,
    tiendaId: null,
    idCajaSesion: null,
    products: [],
    cart: new Map(),
    metodo: 'EFECTIVO',
    filter: 'todos',
    lastSale: null,
    searchTimer: null,
  };

  const tiendaSelect = document.getElementById('tienda');
  const userLabel = document.getElementById('user-label');
  const userAvatar = document.getElementById('user-avatar');
  const searchInput = document.getElementById('search');
  const searchButton = document.getElementById('btn-search');
  const productGrid = document.getElementById('product-grid');
  const productsEmpty = document.getElementById('products-empty');
  const categories = document.getElementById('categories');
  const productCountLabel = document.getElementById('product-count');
  const posTitle = document.getElementById('pos-title');
  const cajaStatus = document.getElementById('caja-status');
  const orderCount = document.getElementById('order-count');
  const orderCount2 = document.getElementById('order-count-2');
  const orderItems = document.getElementById('order-items');
  const subtotalEl = document.getElementById('subtotal');
  const totalEl = document.getElementById('total');
  const cashInput = document.getElementById('cash');
  const cashRow = document.getElementById('cash-row');
  const changeLabel = document.getElementById('change-label');
  const changeEl = document.getElementById('change');
  const paymentGrid = document.getElementById('payment-grid');
  const confirmButton = document.getElementById('confirm');
  const confirmButton2 = document.getElementById('confirm-2');
  const errorBox = document.getElementById('error');
  const saleErrorBox = document.getElementById('sale-error');
  const ticketEl = document.getElementById('ticket-print');

  function initials(name) {
    return String(name || '?')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  }

  function productInitial(name) {
    return String(name || '?')
      .trim()
      .charAt(0)
      .toUpperCase();
  }

  function setError(message) {
    errorBox.textContent = message || '';
  }

  function setSaleError(message) {
    saleErrorBox.textContent = message || '';
  }

  function esEfectivo() {
    return state.metodo === 'EFECTIVO';
  }

  function cartQuantity() {
    let quantity = 0;
    for (const entry of state.cart.values()) quantity += entry.cantidad;
    return quantity;
  }

  function cartTotal() {
    let total = 0;
    for (const entry of state.cart.values()) {
      total += Number(entry.product.precio) * entry.cantidad;
    }
    return Math.round((total + Number.EPSILON) * 100) / 100;
  }

  function daysUntil(value) {
    if (!value) return null;
    const target = new Date(`${String(value).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(target.getTime())) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((target - today) / 86_400_000);
  }

  function isPorVencer(product) {
    return (product.lotes || []).some((lote) => {
      const dias = daysUntil(lote.fecha_vencimiento);
      return Number(lote.cantidad) > 0 && dias !== null && dias >= 0 && dias <= 30;
    });
  }

  function isStockBajo(product) {
    return Number(product.stock_total) <= Number(product.stock_minimo);
  }

  function setPaymentMethod(method) {
    state.metodo = method;
    for (const button of paymentGrid.querySelectorAll('[data-metodo]')) {
      button.classList.toggle('active', button.dataset.metodo === method);
    }
    cashRow.classList.toggle('hidden', !esEfectivo());
    renderTotals();
  }

  function renderTotals() {
    const total = cartTotal();
    const quantity = cartQuantity();
    const cash = Number(cashInput.value) || 0;
    const effective = esEfectivo();

    orderCount.textContent = `${quantity} items`;
    orderCount2.textContent = `${quantity} productos`;
    orderItems.textContent = String(quantity);
    subtotalEl.textContent = money(total);
    totalEl.textContent = money(total);
    changeLabel.textContent = effective ? 'Vuelto' : 'Importe';
    changeEl.textContent = money(effective ? cash - total : total);

    const disabled = state.cart.size === 0 || (effective && cash < total);
    confirmButton.disabled = disabled;
    confirmButton2.disabled = disabled;
    confirmButton.textContent = total > 0 ? `Pagar ${money(total)}` : 'Pagar';
    confirmButton2.textContent = total > 0 ? `Pagar ${money(total)}` : 'Pagar';
  }

  function renderProducts() {
    const filtered = state.products.filter((product) => {
      if (state.filter === 'stock') return Number(product.stock_total) > 0;
      if (state.filter === 'bajo') return isStockBajo(product);
      if (state.filter === 'vencer') return isPorVencer(product);
      return true;
    });

    productCountLabel.textContent = `${filtered.length} productos`;
    productsEmpty.classList.toggle('hidden', filtered.length > 0);

    if (!filtered.length) {
      productGrid.innerHTML = '';
      return;
    }

    productGrid.innerHTML = filtered
      .map((product) => {
        const id = Number(product.id_producto);
        const stock = Number(product.stock_total) || 0;
        const qty = state.cart.get(id) ? state.cart.get(id).cantidad : 0;
        const agotado = stock <= 0;
        const lleno = qty >= stock;
        return `
          <article class="product-card${agotado ? ' out-of-stock' : ''}" data-id="${id}">
            <div class="product-media">
              ${
                product.imagen_url
                  ? `<img src="${escapeHtml(product.imagen_url)}" alt="${escapeHtml(product.nombre)}" />`
                  : `<span class="product-glyph">${escapeHtml(productInitial(product.nombre))}</span>`
              }
              <span class="product-price">${money(product.precio)}</span>
            </div>
            <div class="product-body">
              <div class="product-name">${escapeHtml(product.nombre)}</div>
              <div class="product-code">${escapeHtml(product.codigo || '')} · ${escapeHtml(product.unidad || 'UND')}</div>
              <div class="product-meta">
                <span>${agotado ? 'Sin stock' : 'Stock ' + stock}</span>
                ${isStockBajo(product) ? '<span class="badge danger">Bajo</span>' : ''}
              </div>
              <div class="product-controls">
                <div class="qty-stepper">
                  <button data-action="dec" data-id="${id}" type="button" ${qty === 0 ? 'disabled' : ''} aria-label="Quitar uno">
                    ${icon('minus', 15)}
                  </button>
                  <span>${qty}</span>
                  <button data-action="inc" data-id="${id}" type="button" ${agotado || lleno ? 'disabled' : ''} aria-label="Agregar uno">
                    ${icon('plus', 15)}
                  </button>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderCart() {
    renderTotals();
    renderProducts();

    if (state.cart.size === 0) {
      document.getElementById('cart-lines').innerHTML = `
        <div class="order-empty">
          ${icon('cart', 26)}
          <span>Agrega productos para comenzar</span>
        </div>`;
      return;
    }

    document.getElementById('cart-lines').innerHTML = [...state.cart.values()]
      .map((entry) => {
        const product = entry.product;
        const subtotal = Number(product.precio) * entry.cantidad;
        return `
          <div class="order-line">
            <span class="order-qty">${entry.cantidad}×</span>
            <span class="order-line-name" title="${escapeHtml(product.nombre)}">${escapeHtml(product.nombre)}</span>
            <span class="order-line-price">${money(subtotal)}</span>
          </div>
        `;
      })
      .join('');
  }

  function addProduct(product, delta) {
    const id = Number(product.id_producto);
    const stock = Number(product.stock_total) || 0;
    const current = state.cart.get(id) ? state.cart.get(id).cantidad : 0;
    const next = current + delta;
    if (next <= 0) {
      state.cart.delete(id);
    } else if (next > stock) {
      setSaleError(`Stock insuficiente para ${product.nombre}`);
      return;
    } else {
      state.cart.set(id, { product: { ...product, stock_total: stock }, cantidad: next });
      setSaleError('');
    }
    renderCart();
  }

  async function loadProducts(query) {
    setError('');
    try {
      const url =
        '/productos/buscar?q=' +
        encodeURIComponent(query || '') +
        '&tienda_id=' +
        encodeURIComponent(state.tiendaId);
      state.products = await SurtiaApi.get(url);
      renderProducts();
    } catch (error) {
      setError(error.message);
    }
  }

  async function searchProducts(query, autoAdd) {
    if (!query) {
      await loadProducts('');
      return;
    }
    setError('');
    try {
      const url =
        '/productos/buscar?q=' +
        encodeURIComponent(query) +
        '&tienda_id=' +
        encodeURIComponent(state.tiendaId);
      const products = await SurtiaApi.get(url);
      state.products = products;
      renderProducts();

      if (autoAdd) {
        const exact = products.find(
          (product) => product.codigo === query || product.codigo_barras === query,
        );
        if (exact) {
          addProduct(exact, 1);
          searchInput.value = '';
          return;
        }
        if (products.length === 1) {
          addProduct(products[0], 1);
          searchInput.value = '';
        }
      }
    } catch (error) {
      setError(error.message);
    }
  }

  function renderTicket(sale) {
    const tiendaName = tiendaSelect.selectedOptions[0]
      ? tiendaSelect.selectedOptions[0].textContent
      : 'Tienda ' + sale.tienda_id;
    const lines = (sale.detalle || [])
      .map(
        (item) => `
        <div class="ticket-line">
          <span>${escapeHtml(item.nombre)} x ${item.cantidad}</span>
          <span>${money(item.subtotal)}</span>
        </div>`,
      )
      .join('');

    ticketEl.innerHTML = `
      <h2>SURTIA</h2>
      <div class="ticket-line"><span>Comprobante</span><span>${escapeHtml(sale.numero_comprobante)}</span></div>
      <div class="ticket-line"><span>Fecha</span><span>${escapeHtml(new Date().toLocaleString('es-PE'))}</span></div>
      <div class="ticket-line"><span>Tienda</span><span>${escapeHtml(tiendaName)}</span></div>
      <div class="ticket-line"><span>Cajero</span><span>${escapeHtml(state.user ? state.user.nombre : '')}</span></div>
      <div class="ticket-sep"></div>
      ${lines}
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
          : `<div class="ticket-line"><span>Pago</span><span>${escapeHtml(
              sale.medio_pago,
            )}</span></div>`
      }
      <div class="ticket-sep"></div>
      <p style="text-align: center">Comprobante interno · No fiscal</p>
      <div class="ticket-actions">
        <button id="ticket-print-btn" class="btn" type="button">Imprimir</button>
        <button id="ticket-new-btn" class="btn secondary" type="button">Nueva venta</button>
      </div>
    `;
    ticketEl.classList.add('visible');
    ticketEl.querySelector('#ticket-print-btn').addEventListener('click', () => {
      window.print();
    });
    ticketEl.querySelector('#ticket-new-btn').addEventListener('click', () => {
      ticketEl.classList.remove('visible');
      ticketEl.innerHTML = '';
      searchInput.focus();
    });
    ticketEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function confirmSale() {
    setSaleError('');
    setError('');
    if (state.cart.size === 0) {
      setSaleError('Agrega productos al carrito');
      return;
    }

    const total = cartTotal();
    const cash = Number(cashInput.value) || 0;
    const effective = esEfectivo();
    if (effective && cash < total) {
      setSaleError('El efectivo recibido es menor al total');
      return;
    }

    const items = [...state.cart.values()].map((entry) => ({
      id_producto: Number(entry.product.id_producto),
      cantidad: entry.cantidad,
    }));

    confirmButton.disabled = true;
    confirmButton2.disabled = true;
    try {
      const payload = {
        tienda_id: state.tiendaId,
        medio_pago: state.metodo,
        monto_recibido: effective ? cash : total,
        items,
      };
      if (state.idCajaSesion) payload.id_caja_sesion = state.idCajaSesion;
      const sale = await SurtiaApi.post('/ventas', payload);
      state.lastSale = sale;
      state.cart.clear();
      cashInput.value = '0';
      renderCart();
      renderTicket(sale);
      await loadProducts('');
    } catch (error) {
      setSaleError(error.message);
      renderTotals();
    }
  }

  async function loadCaja() {
    try {
      const sesion = await SurtiaApi.get(
        '/caja/actual?tienda_id=' + encodeURIComponent(state.tiendaId),
      );
      state.idCajaSesion = sesion ? sesion.id_caja_sesion : null;
      cajaStatus.classList.toggle('closed', !sesion);
      cajaStatus.innerHTML = `<span class="dot"></span> ${
        sesion ? 'Caja #' + sesion.id_caja_sesion + ' abierta' : 'Caja cerrada'
      }`;
    } catch {
      state.idCajaSesion = null;
      cajaStatus.classList.add('closed');
      cajaStatus.innerHTML = '<span class="dot"></span> Caja: —';
    }
  }

  productGrid.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const id = Number(button.dataset.id);
    const product = state.products.find((item) => Number(item.id_producto) === id);
    if (!product) return;
    addProduct(product, button.dataset.action === 'inc' ? 1 : -1);
  });

  categories.addEventListener('click', (event) => {
    const chip = event.target.closest('button[data-filter]');
    if (!chip) return;
    state.filter = chip.dataset.filter;
    for (const button of categories.querySelectorAll('[data-filter]')) {
      button.classList.toggle('active', button === chip);
    }
    renderProducts();
  });

  paymentGrid.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-metodo]');
    if (!button) return;
    setPaymentMethod(button.dataset.metodo);
  });

  searchInput.addEventListener('input', () => {
    window.clearTimeout(state.searchTimer);
    const query = searchInput.value.trim();
    state.searchTimer = window.setTimeout(() => searchProducts(query, false), 260);
  });

  searchInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    searchProducts(searchInput.value.trim(), true);
  });

  searchButton.addEventListener('click', () => {
    searchProducts(searchInput.value.trim(), false);
  });

  cashInput.addEventListener('input', renderTotals);
  confirmButton.addEventListener('click', confirmSale);
  confirmButton2.addEventListener('click', confirmSale);

  tiendaSelect.addEventListener('change', async () => {
    state.tiendaId = Number(tiendaSelect.value);
    state.cart.clear();
    state.products = [];
    const tienda = state.user.tiendas.find(
      (item) => Number(item.id_tienda) === state.tiendaId,
    );
    posTitle.textContent = tienda ? `Caja rápida · ${tienda.nombre}` : 'Caja rápida';
    renderCart();
    await loadCaja();
    await loadProducts('');
    searchInput.focus();
  });

  document.getElementById('logout').addEventListener('click', () => {
    SurtiaApi.logout();
  });

  async function init() {
    document.querySelectorAll('[data-icon]').forEach((element) => {
      element.innerHTML = icon(element.dataset.icon, 18);
    });

    try {
      const user = await SurtiaApi.me();
      state.user = user;
      userLabel.textContent = user.nombre;
      userAvatar.textContent = initials(user.nombre);

      const tiendas = user.tiendas || [];
      if (!tiendas.length) {
        setError('No tienes tiendas asignadas. Contacta al administrador.');
        return;
      }

      tiendaSelect.innerHTML = tiendas
        .map(
          (tienda) =>
            `<option value="${tienda.id_tienda}">${escapeHtml(tienda.nombre)}</option>`,
        )
        .join('');
      state.tiendaId = Number(tiendas[0].id_tienda);
      tiendaSelect.value = String(state.tiendaId);
      posTitle.textContent = `Caja rápida · ${tiendas[0].nombre}`;

      setPaymentMethod('EFECTIVO');
      renderCart();
      await loadCaja();
      await loadProducts('');
      searchInput.focus();
    } catch (error) {
      setError(error.message);
    }
  }

  init();
})();
