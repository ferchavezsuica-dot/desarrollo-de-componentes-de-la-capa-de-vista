# 01 — Requisitos

> Resumen operativo. La fuente de verdad es `spec.md`.

## Actores

- **Administrador**: RMS, reportes, configuración y POS. Varias tiendas posibles.
- **Empleado**: POS y consulta de stock. Sin costos ni reportes. Una tienda.
- **Cliente** y **Proveedor**: externos, no usan el sistema.

## Requisitos funcionales

| ID    | Requisito                                                                       | MVP |
| ----- | ------------------------------------------------------------------------------- | --- |
| RF-01 | Gestión de tiendas y asignación de usuarios (`usuario_tienda`).                 | 1   |
| RF-02 | Productos con código, código de barras, unidad, costo, precio y `stock_minimo`. | 1   |
| RF-03 | Stock actual, kardex, stock bajo y ajustes.                                     | 1   |
| RF-04 | Compras a proveedores y pedidos.                                                | 2   |
| RF-05 | Ventas POS con carrito, efectivo, vuelto, comprobante y descuento de stock.     | 1   |
| RF-06 | Reportes de ventas y stock bajo.                                                | 1   |

## Requisitos no funcionales

| ID     | Requisito                                                  |
| ------ | ---------------------------------------------------------- |
| RNF-01 | Confirmación de venta < 2 s; consultas indexadas.          |
| RNF-02 | JWT httpOnly, bcryptjs, helmet, rate limit.                |
| RNF-03 | Backend stateless; sesión desde token.                     |
| RNF-04 | Node.js 22, MySQL 8 / MariaDB 10.6+, navegadores modernos. |
| RNF-05 | POS con teclado/escáner; RMS responsive.                   |
| RNF-06 | Autorización por rol; Empleado sin costos ni reportes.     |

## Historias de usuario

14 HU / 69 puntos. Ver tabla completa en `spec.md` sección 8. No agregar HU.

## Criterios de aceptación

- **CA1**: producto guardado con `stock_minimo`.
- **CA2**: venta transaccional con stock, venta/detalle, medio de pago y monto recibido.
- **CA3**: stock insuficiente rechaza la venta sin insertar nada.
- **CA4**: efectivo ≥ total, vuelto calculado, comprobante imprimible.
- **CA5**: Empleado sin RMS, costos ni reportes.
- **CA6**: `v_kardex` y `v_stock_actual` reflejan ventas, compras y ajustes.

## Fuera de alcance

Guías de remisión, facturas, boletas fiscales, devoluciones MVP 1,
Yape/Plin/tarjeta MVP 1, "Product Owner", triggers/procedimientos de negocio.
