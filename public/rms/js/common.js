/* global window, document, SurtiaApi, Surtia */
(function () {
  'use strict';

  const { escapeHtml, icon } = Surtia;
  const SEARCH_PAGES = new Set(['productos', 'stock']);

  const NAV_GROUPS = [
    {
      label: 'Principal',
      items: [
        { key: 'dashboard', href: '/rms/', label: 'Inicio', icon: 'home' },
        { key: 'pos', href: '/pos/', label: 'Abrir POS', icon: 'cart', external: true },
      ],
    },
    {
      label: 'Catálogo',
      items: [
        {
          key: 'productos',
          href: '/rms/productos.html',
          label: 'Productos',
          icon: 'box',
        },
        { key: 'unidades', href: '/rms/unidades.html', label: 'Unidades', icon: 'tag' },
        { key: 'tiendas', href: '/rms/tiendas.html', label: 'Tiendas', icon: 'store' },
      ],
    },
    {
      label: 'Operación',
      items: [
        {
          key: 'stock',
          href: '/rms/stock.html',
          label: 'Stock / Kardex',
          icon: 'package',
        },
        { key: 'ventas', href: '/rms/ventas.html', label: 'Ventas', icon: 'receipt' },
        { key: 'compras', href: '/rms/compras.html', label: 'Compras', icon: 'truck' },
        {
          key: 'pedidos',
          href: '/rms/pedidos.html',
          label: 'Pedidos',
          icon: 'clipboard',
        },
        {
          key: 'proveedores',
          href: '/rms/proveedores.html',
          label: 'Proveedores',
          icon: 'users',
        },
        { key: 'caja', href: '/rms/caja.html', label: 'Caja', icon: 'wallet' },
      ],
    },
    {
      label: 'Análisis',
      items: [
        { key: 'reportes', href: '/rms/reportes.html', label: 'Reportes', icon: 'chart' },
      ],
    },
    {
      label: 'Sistema',
      items: [
        {
          key: 'usuarios',
          href: '/rms/usuarios.html',
          label: 'Usuarios',
          icon: 'settings',
        },
      ],
    },
  ];

  function initials(name) {
    return String(name || '?')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  }

  function navLink(item, active) {
    const cls = item.key === active ? 'rms-nav-item active' : 'rms-nav-item';
    const external = item.external ? ' target="_self"' : '';
    return `<a class="${cls}" href="${item.href}"${external}>${icon(item.icon, 17)}<span>${escapeHtml(item.label)}</span></a>`;
  }

  async function init(options) {
    const opts = options || {};
    const user = await SurtiaApi.me();

    if (user.rol !== 'ADMINISTRADOR') {
      window.location.href = '/';
      throw new Error('Solo el Administrador accede a RMS.NET');
    }

    const topbar = document.getElementById('topbar');
    const sidebar = document.getElementById('sidebar');
    document.title = (opts.title || 'RMS') + ' · SURTIA RMS.NET';

    topbar.innerHTML = `
      <div class="rms-topbar-left">
        <div class="rms-breadcrumb">
          <strong>RMS.NET</strong>
          <span>Back office · ${escapeHtml(opts.title || 'Panel')}</span>
        </div>
      </div>
      <div class="rms-topbar-right">
        ${
          SEARCH_PAGES.has(opts.active)
            ? `<label class="search-pill rms-search">
                 ${icon('search', 16)}
                 <input id="global-search" type="search" placeholder="Buscar producto por código o nombre…" autocomplete="off" />
               </label>`
            : ''
        }
        <a class="icon-btn plain" href="/" title="Launcher">${icon('grid', 18)}</a>
        <button id="notif" class="icon-btn plain" type="button" title="Pedidos">
          ${icon('bell', 18)}
          <span class="notification-dot"></span>
        </button>
        <div class="user-chip">
          <span class="avatar">${escapeHtml(initials(user.nombre))}</span>
          <span class="user-meta">
            <strong>${escapeHtml(user.nombre)}</strong>
            <small>${escapeHtml(user.rol)}</small>
          </span>
        </div>
        <button id="logout" class="icon-btn plain" type="button" title="Salir">
          ${icon('logout', 18)}
        </button>
      </div>
    `;

    sidebar.innerHTML = `
      <div class="brand">
        <span class="logo-mark">${icon('logo', 20)}</span>
        <span>SURTIA RMS<small>Back office</small></span>
      </div>
      ${NAV_GROUPS.map(
        (group) => `
        <div class="nav-group-label">${group.label}</div>
        <nav>${group.items.map((item) => navLink(item, opts.active)).join('')}</nav>
      `,
      ).join('')}
    `;

    document.getElementById('logout').addEventListener('click', () => {
      SurtiaApi.logout();
    });

    document.getElementById('notif').addEventListener('click', () => {
      window.location.href = '/rms/pedidos.html';
    });

    const search = document.getElementById('global-search');
    if (search) {
      const params = new URLSearchParams(window.location.search);
      const initialQuery = params.get('buscar') || '';
      if (initialQuery) search.value = initialQuery;

      let timer = null;
      const emitSearch = () => {
        window.dispatchEvent(
          new CustomEvent('surtia:product-search', {
            detail: { q: search.value.trim() },
          }),
        );
      };

      search.addEventListener('input', () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(emitSearch, 220);
      });

      search.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        window.clearTimeout(timer);
        emitSearch();
      });
    }

    return user;
  }

  window.SurtiaRms = { init, escapeHtml, money: Surtia.money, icon };
})();
