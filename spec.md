# spec.md — Especificación de SURTIA (POS.NET + RMS.NET)

> **Fuente de verdad del código.** Si algo no está aquí, preguntar antes de implementar.
> Este documento prevalece sobre `plan.md`, `tasks.md` y `docs/`.

## 1. Contexto y problema

Una cadena de tiendas de abarrotes opera con cuadernos, hojas de cálculo y un
punto de venta aislado. Esto produce quiebres de stock, ventas sin trazabilidad,
comprobantes inconsistentes y reportes tardíos. SURTIA centraliza la operación de
varias tiendas sobre una sola base de datos: la caja (POS.NET) registra ventas y
descuenta stock; el back office (RMS.NET) administra catálogo, stock, usuarios y
reportes.

## 2. Objetivo, alcance y métricas

**Objetivo.** Entregar una suite web con autenticación por rol, caja con cobro en
efectivo y back office de catálogo/stock, sobre un modelo de datos normalizado.

**Alcance.** MVP 1 (autenticación, launcher, catálogo, stock/kardex, POS con
efectivo, comprobante interno, reportes básicos, usuarios/roles y pruebas) y
MVP 2 (compras, proveedores, pedidos, caja, Yape/Plin/tarjeta, devoluciones,
reportes ampliados y alertas).

**Métricas de éxito.**

- Una venta POS se confirma en menos de 2 s con stock consistente.
- 0 ventas confirmadas con stock insuficiente.
- 100 % de ventas con comprobante interno recuperable.
- Cobertura de los CA1–CA6 con pruebas automatizadas.

## 3. Actores y roles

| Actor             | Descripción                               | Acceso                                              |
| ----------------- | ----------------------------------------- | --------------------------------------------------- |
| **Administrador** | Dueño o encargado de una o varias tiendas | RMS completo, reportes, configuración y POS         |
| **Empleado**      | Cajero o auxiliar de una tienda           | POS y consulta de stock; **sin costos ni reportes** |
| **Cliente**       | Comprador externo                         | No usa el sistema                                   |
| **Proveedor**     | Suministrador externo                     | No usa el sistema; se registra en compras (MVP 2)   |

- No existe el cargo "Product Owner".
- "Encargado" = ADMINISTRADOR con acceso a una tienda.
- Un Administrador puede tener varias tiendas; un Empleado, una.

## 4. Módulos

### Launcher

Pantalla posterior al login con dos tarjetas: **POS.NET** y **RMS.NET**.
Las tarjetas se muestran según el rol: el Empleado solo ve POS.NET (y consulta de
stock desde POS); el Administrador ve ambas.

### POS.NET (caja)

Login -> launcher -> POS. Vender, escanear/buscar, carrito, total, efectivo,
vuelto, confirmar, comprobante interno e impresión. Descuenta stock vía movimientos.

### RMS.NET (back office)

Dashboard con productos, precios, stock, kardex, ajustes, compras, pedidos,
proveedores, reportes, usuarios y roles. MVP 1 cubre catálogo, stock/kardex,
ajustes, ventas, reportes básicos y usuarios/roles.

## 5. Requisitos funcionales

### RF-01 — Tiendas

Registrar, listar, editar y desactivar tiendas. Asignar usuarios a tiendas
mediante `usuario_tienda`. Toda operación de venta, compra, ajuste o caja valida
la asignación del usuario a la tienda con FK compuesta.

### RF-02 — Productos y precios

CRUD de productos con código único, código de barras opcional y único, unidad de
medida, costo, precio, `stock_minimo` e imagen opcional (`imagen_url`).
`producto.precio` y `producto.costo` son los valores vigentes; los precios/costos
históricos se guardan en los detalles. Al crear un producto se puede registrar
stock inicial por tienda mediante ajustes de entrada.

### RF-03 — Stock y kardex

Consultar stock actual por tienda, lote y producto desde `v_stock_actual`;
consultar movimientos desde `v_kardex`; detectar faltantes con `v_stock_bajo`;
registrar ajustes (`MERMA`, `VENCIMIENTO`, `PERDIDA`, `CORRECCION`) en
`ajuste_stock` + `detalle_ajuste`. No existen tablas `stock` ni `kardex`.

### RF-04 — Compras (MVP 2)

Registrar compras a proveedores en `compra` + `detalle_compra`, creando el lote
si falta. La compra suma stock a través de `v_kardex`.

### RF-05 — Ventas POS

Buscar/escanear producto, armar carrito, calcular total, cobrar en efectivo,
calcular vuelto, confirmar en transacción, generar comprobante interno y
descontar stock. Validar stock con bloqueo de lotes (`SELECT ... FOR UPDATE`).
Si la cantidad supera el stock, rechazar la venta sin insertar nada.

### RF-06 — Reportes

Reporte de ventas por día, periodo y tienda usando `v_venta_total`; reporte de
stock bajo usando `v_stock_bajo`. Solo Administrador. El Empleado no accede.

## 6. Requisitos no funcionales

| ID                           | Requisito                                                                                |
| ---------------------------- | ---------------------------------------------------------------------------------------- |
| **RNF-01 Rendimiento**       | Confirmar venta < 2 s en condiciones normales; consultas de stock con índices.           |
| **RNF-02 Seguridad**         | JWT en cookie httpOnly, SameSite=Strict, bcryptjs, helmet, rate limit en login.          |
| **RNF-03 Disponibilidad**    | Backend stateless; la sesión se reconstruye desde el token.                              |
| **RNF-04 Compatibilidad**    | Node.js 22, MySQL 8 / MariaDB 10.6+, navegadores modernos.                               |
| **RNF-05 Usabilidad**        | POS operado con teclado/lector USB; RMS responsive con tablas y filtros.                 |
| **RNF-06 Control de acceso** | Autorización por rol en backend y frontend; el Empleado nunca recibe costos ni reportes. |

## 7. Alcance por MVP

### MVP 1

Autenticación, launcher por rol, catálogo (productos/precios), stock/kardex y
ajustes, POS con efectivo, comprobante interno, reportes básicos, usuarios/roles
y pruebas. Medio de pago: **EFECTIVO**.

### MVP 2

Compras, proveedores, pedidos a proveedores, caja (apertura/cierre),
Yape/Plin/tarjeta, devoluciones, reportes ampliados y alertas.

La tabla `medio_pago` se siembra con EFECTIVO, YAPE, PLIN y TARJETA; MVP 1 solo
usa EFECTIVO.

## 8. Historias de usuario (14 HU / 69 puntos)

| HU    | Épica            | Historia                                                                                | Puntos | MVP |
| ----- | ---------------- | --------------------------------------------------------------------------------------- | -----: | --- |
| HU-01 | Auth             | Como usuario quiero iniciar y cerrar sesión para acceder según mi rol.                  |      5 | 1   |
| HU-02 | Auth             | Como usuario quiero un launcher que muestre solo los módulos de mi rol.                 |      3 | 1   |
| HU-03 | RMS catálogo     | Como Administrador quiero gestionar tiendas y asignar usuarios.                         |      3 | 1   |
| HU-04 | RMS catálogo     | Como Administrador quiero gestionar productos, precios, costos y stock mínimo.          |      8 | 1   |
| HU-05 | RMS catálogo     | Como Administrador quiero gestionar unidades de medida y códigos de barras.             |      3 | 1   |
| HU-06 | RMS stock        | Como Administrador/Empleado quiero consultar stock actual y kardex por tienda.          |      5 | 1   |
| HU-07 | POS              | Como Empleado quiero escanear/buscar productos, armar un carrito y ver el total.        |      8 | 1   |
| HU-08 | POS              | Como Empleado quiero cobrar en efectivo, ver el vuelto y emitir un comprobante interno. |      8 | 1   |
| HU-09 | POS              | Como sistema quiero descontar stock automáticamente al confirmar una venta.             |      5 | 1   |
| HU-10 | RMS stock        | Como Administrador quiero registrar ajustes de stock con motivo y observación.          |      5 | 1   |
| HU-11 | RMS reportes     | Como Administrador quiero reportes de ventas por periodo/tienda y de stock bajo.        |      5 | 1   |
| HU-12 | RMS usuarios     | Como Administrador quiero gestionar usuarios, roles y tiendas asignadas.                |      5 | 1   |
| HU-13 | RMS compras      | Como Administrador quiero registrar compras y proveedores para reponer stock.           |      3 | 2   |
| HU-14 | RMS pedidos/caja | Como Administrador quiero pedidos a proveedores y apertura/cierre de caja.              |      3 | 2   |

**Total: 14 HU, 69 puntos.** No agregar historias nuevas sin aprobación.

## 9. Criterios de aceptación

### CA1 — Producto con stock mínimo

Un producto se guarda con `codigo` único, `precio` y `stock_minimo`; aparece en
el catálogo del RMS con esos valores.

### CA2 — Venta POS en transacción

Una venta se confirma dentro de una transacción: valida stock, inserta `venta` y
`detalle_venta`, guarda `id_medio_pago` y `monto_recibido`; el stock se refleja
inmediatamente en `v_stock_actual`.

### CA3 — Stock insuficiente

Si la cantidad solicitada supera el stock disponible, la venta se rechaza y no
se inserta ni `venta` ni `detalle_venta`.

### CA4 — Efectivo, vuelto y comprobante

El efectivo recibido debe ser `>= total`. El vuelto se calcula
(`monto_recibido - total`) y no se almacena. El comprobante interno es imprimible.

### CA5 — Aislamiento del Empleado

El Empleado no accede a RMS, costos ni reportes (HTTP 403), ni recibe campos de
costo en las respuestas.

### CA6 — Kardex y stock consistentes

`v_kardex` y `v_stock_actual` reflejan ventas, compras y ajustes de forma
consistente (las ventas restan, las compras y entradas suman).

## 10. Fuera de alcance

- Guías de remisión, facturas y boletas fiscales.
- Devoluciones en MVP 1.
- Yape/Plin/tarjeta en MVP 1 (la tabla `medio_pago` ya los contempla).
- "Product Owner" como cargo.
- Triggers o procedimientos almacenados para reglas de negocio.
- Tablas `stock` o `kardex`; columnas almacenadas `total`, `subtotal`, `vuelto` o `saldo`.

## 11. Trazabilidad RF -> HU -> CUN -> DFD -> tablas/vistas

| RF                 | HU                  | CUN            | DFD          | Tablas / Vistas                                                                                                       |
| ------------------ | ------------------- | -------------- | ------------ | --------------------------------------------------------------------------------------------------------------------- |
| RF-01 Tiendas      | HU-02, HU-03, HU-12 | CUN-01, CUN-02 | DFD-1, DFD-2 | `tienda`, `usuario_tienda`                                                                                            |
| RF-02 Productos    | HU-04, HU-05        | CUN-03         | DFD-2        | `producto`, `unidad_medida`, `lote`                                                                                   |
| RF-03 Stock/Kardex | HU-06, HU-09, HU-10 | CUN-04, CUN-06 | DFD-3        | `ajuste_stock`, `detalle_ajuste`, `v_stock_actual`, `v_kardex`, `v_stock_bajo`                                        |
| RF-04 Compras      | HU-13               | CUN-05         | DFD-3        | `proveedor`, `compra`, `detalle_compra`, `pedido_compra`, `detalle_pedido_compra`, `v_compra_total`, `v_pedido_total` |
| RF-05 Ventas POS   | HU-07, HU-08, HU-09 | CUN-06         | DFD-4        | `venta`, `detalle_venta`, `medio_pago`, `caja_sesion`, `v_venta_total`, `v_caja_resumen`                              |
| RF-06 Reportes     | HU-11               | CUN-07         | DFD-4        | `v_venta_total`, `v_stock_bajo`, `v_kardex`                                                                           |

CUN = caso de uso de negocio; DFD = diagrama de flujo de datos de nivel 1–2.
Los documentos académicos se corregirán en una fase posterior; **no se modifican
en este paso**.
