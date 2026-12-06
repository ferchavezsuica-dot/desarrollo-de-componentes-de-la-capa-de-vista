# plan.md — Plan técnico de SURTIA

> Plan derivado de `spec.md`. Si hay conflicto, prevalece `spec.md`.

## 1. Arquitectura

Tres capas, con POS.NET y RMS.NET como dos vistas sobre el mismo backend:

```
┌─────────────────────────── public/ (vista) ───────────────────────────┐
│  login.html   index.html (launcher)   pos/   rms/   shared/            │
└───────────────────────────────┬───────────────────────────────────────┘
                                │ fetch /api (cookie httpOnly)
┌───────────────────────────────▼───────────────────────────────────────┐
│  src/routes  ->  src/controllers  ->  src/services (reglas de negocio) │
│                                   ->  src/repositories (mysql2)       │
└───────────────────────────────┬───────────────────────────────────────┘
                                │ SQL
┌───────────────────────────────▼───────────────────────────────────────┐
│  MySQL / MariaDB: 18 tablas base + 7 vistas                           │
└───────────────────────────────────────────────────────────────────────┘
```

- **POS.NET** consume `auth`, `productos/buscar`, `stock`, `ventas`.
- **RMS.NET** consume `productos`, `stock`, `ventas`, `reportes`, `usuarios`, `tiendas`.
- Ambos comparten `src/` y la base de datos.

## 2. Stack

- Node.js 22 + Express 4 (CommonJS).
- MySQL/MariaDB con `mysql2/promise`.
- JWT en cookie httpOnly, `bcryptjs`, `helmet`, `express-rate-limit`, `morgan`.
- Validación con `zod`.
- Frontend HTML/CSS/JS vanilla (sin frameworks).
- Pruebas con Vitest + Supertest; ESLint + Prettier.

## 3. Modelo de datos

18 tablas base:

1. `rol`
2. `tienda`
3. `usuario`
4. `usuario_tienda`
5. `unidad_medida`
6. `producto`
7. `lote`
8. `proveedor`
9. `medio_pago`
10. `caja_sesion`
11. `venta`
12. `detalle_venta`
13. `ajuste_stock`
14. `detalle_ajuste`
15. `pedido_compra`
16. `detalle_pedido_compra`
17. `compra`
18. `detalle_compra`

7 vistas: `v_kardex`, `v_stock_actual`, `v_stock_bajo`, `v_venta_total`,
`v_compra_total`, `v_pedido_total`, `v_caja_resumen`.

El DDL completo y obligatorio vive en `db/schema.sql`.

### Normalización

- **1FN (atomicidad):** no hay grupos repetidos; cada línea de venta, compra,
  ajuste o pedido está en su tabla de detalle.
- **2FN (dependencia completa):** los detalles dependen de su clave completa y
  tienen claves de negocio únicas: `(id_venta, id_lote)`,
  `(id_compra, id_lote)`, `(id_ajuste, id_lote, tipo)`, `(id_pedido, id_producto)`.
- **3FN (sin dependencias transitivas):** `rol`, `tienda`, `unidad_medida`,
  `proveedor` y `medio_pago` están en catálogos propios; no se repiten sus datos
  en ventas, compras ni productos.
- **Sin columnas derivadas:** no se almacenan `total`, `subtotal`, `vuelto` ni
  `saldo`; se calculan en vistas o en servicios.
- **Kardex y stock son vistas:** `v_kardex` unifica ventas (SALIDA), compras
  (ENTRADA) y ajustes (ENTRADA/SALIDA); `v_stock_actual` agrega esos movimientos
  por tienda, lote y producto; `v_stock_bajo` compara con `producto.stock_minimo`.
- **Multi-tienda:** `usuario_tienda` resuelve el N:M usuario–tienda; las FK
  compuestas de `venta`, `compra`, `ajuste_stock` y `caja_sesion` validan la
  asignación.
- **Precios históricos:** `detalle_venta.precio_unitario` y
  `detalle_compra.costo_unitario` guardan el valor del documento;
  `producto.precio` y `producto.costo` son los valores vigentes.

## 4. API REST

### Autenticación

- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET  /api/auth/me`

### Tiendas (Admin)

- `GET/POST/PUT/DELETE /api/tiendas`

### Productos (Admin; el Empleado solo busca sin costos)

- `GET/POST/PUT/DELETE /api/productos`
- `GET /api/productos/buscar?q=&tienda_id=`

### Stock

- `GET /api/stock?tienda_id=`
- `GET /api/stock/kardex?tienda_id=&id_producto=`
- `POST /api/stock/ajustes` (Admin)

### Ventas

- `POST /api/ventas` (POS)
- `GET  /api/ventas?tienda_id=&desde=&hasta=`
- `GET  /api/ventas/:id`
- `GET  /api/ventas/:id/ticket`

### Compras y pedidos (MVP 2)

- `POST /api/compras`, `GET /api/compras`
- `POST /api/pedidos`, `GET /api/pedidos`

### Reportes (Admin)

- `GET /api/reportes/ventas?tienda_id=&desde=&hasta=`
- `GET /api/reportes/stock-bajo`

### Usuarios (Admin)

- `GET/POST/PUT/DELETE /api/usuarios`

### Caja (MVP 2)

- `POST /api/caja/abrir`, `POST /api/caja/cerrar`

Formato de error: `{ "error": "mensaje" }`.

## 5. Flujos

### POS.NET

```
login -> launcher -> POS -> escanear/buscar -> carrito -> total
      -> efectivo recibido -> vuelto calculado -> confirmar
      -> POST /api/ventas -> imprimir comprobante -> nueva venta
```

### RMS.NET

```
login -> launcher -> RMS -> dashboard -> productos / precios / stock / kardex /
ventas / reportes / usuarios   (MVP2: compras / pedidos / proveedores / caja)
```

## 6. Transacciones

- **Venta** (CA2/CA3):
  ```
  BEGIN;
  SELECT ... FROM lote WHERE id_producto IN (...) FOR UPDATE;
  consultar v_stock_actual;
  validar cantidad disponible (si no alcanza -> ROLLBACK, 409);
  INSERT venta; INSERT detalle_venta;
  COMMIT;
  ```
- **Ajuste:** `INSERT ajuste_stock` + `INSERT detalle_ajuste`.
- **Compra (MVP 2):** `INSERT compra` + `INSERT detalle_compra`; crear `lote` si falta.
- **Nunca** escribir en `stock` ni `kardex`: son vistas.

## 7. Seguridad

- JWT en cookie httpOnly, `SameSite=Strict`, `Secure` en producción.
- Hash con bcryptjs (10 rondas por defecto).
- `helmet`, rate limit en `/api/auth/login`, `morgan` para trazas.
- Autorización por rol (`requireRole`) y validación de tienda (`usuario_tienda`).
- El Empleado nunca recibe `costo` ni accede a reportes.

## 8. Pruebas

- CA1–CA6 en `tests/integration`.
- Auth: login, logout, sin token, rol denegado.
- Productos: CA1 con `stock_minimo`.
- Ventas: CA2 stock, CA3 rechazo, CA4 efectivo/vuelto/ticket, CA5 aislamiento, CA6 kardex.
- Stock: ajuste y `v_stock_actual`.
- Compras: suma stock (MVP 2).
- Reportes: `v_venta_total` y periodo.
- Verificaciones de esquema: no hay tablas `stock`/`kardex` ni columnas
  `total`/`subtotal`/`vuelto`/`saldo`.

Las pruebas de integración requieren DB real y se habilitan con `SURTIA_TEST_DB=1`.

## 9. Riesgos

| Riesgo                   | Mitigación                                                      |
| ------------------------ | --------------------------------------------------------------- |
| Concurrencia de stock    | Transacción + `SELECT ... FOR UPDATE` sobre `lote`              |
| Rendimiento de vistas    | Índices en `venta(id_tienda, fecha_hora)`, `lote(id_producto)`  |
| Impresión de comprobante | Ventana imprimible con CSS `@media print`                       |
| Escaneo USB              | El lector se comporta como teclado; Enter agrega al carrito     |
| MySQL vs MariaDB         | DDL compatible con ambos; CHECK soportado en versiones objetivo |
| Multi-tienda             | FK compuestas contra `usuario_tienda`                           |

## 10. Decisiones (ADR)

- `ADR-001` — POS.NET y RMS.NET comparten backend y base de datos.
- `ADR-002` — Modelo normalizado de 18 tablas y 7 vistas.
- `ADR-003` — Kardex y stock como vistas, no tablas.
- `ADR-004` — Cobro en efectivo con vuelto calculado y comprobante interno.
