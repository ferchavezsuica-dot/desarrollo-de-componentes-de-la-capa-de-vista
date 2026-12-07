# tasks.md — Plan de tareas de SURTIA

> Derivado de `plan.md`. Actualizar el estado al cerrar cada tarea.
> Estados: `Pendiente`, `En progreso`, `Hecho`, `Bloqueada`.

## Tareas de ingeniería (SDD)

### E0 — Setup del proyecto

| ID   | Descripción                                                                                                            | Depende de | Criterio de done                               | Estado |
| ---- | ---------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------- | ------ |
| E0.1 | Inicializar `package.json`, dependencias y scripts (`dev`, `start`, `db:setup`, `db:reset`, `lint`, `format`, `test`). | —          | `npm install` instala sin errores              | Hecho  |
| E0.2 | Configurar ESLint 9 (flat), Prettier, `jsconfig.json` y `.vscode/`.                                                    | E0.1       | `npm run lint` y `npm run format` funcionan    | Hecho  |
| E0.3 | Crear `.env.example`, `src/config/env.js` y `src/db/pool.js`.                                                          | E0.1       | El servidor lee configuración y crea el pool   | Hecho  |
| E0.4 | Configurar agentes, comandos y skills de opencode.                                                                     | E0.1       | `.opencode/` completo y `opencode.json` válido | Hecho  |

### E1 — Base de datos

| ID   | Descripción                                                                                                                                | Depende de | Criterio de done                          | Estado |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ----------------------------------------- | ------ |
| E1.1 | `db/schema.sql`: 18 tablas y 7 vistas exactas.                                                                                             | E0.3       | `SHOW TABLES` = 18; vistas = 7            | Hecho  |
| E1.2 | `db/seed.sql`: roles, tienda, usuarios, `usuario_tienda`, medios de pago, unidades, productos, lotes, stock inicial por ajuste, proveedor. | E1.1       | Seed idempotente sobre DB limpia          | Hecho  |
| E1.3 | `db/setup.js` con `--reset`; crear DB y aplicar schema/seed.                                                                               | E1.1, E1.2 | `npm run db:setup` y `db:reset` funcionan | Hecho  |
| E1.4 | Prueba de migración: no hay tablas `stock`/`kardex` ni columnas derivadas.                                                                 | E1.1       | Verificación automatizada pasa            | Hecho  |

### E2 — Autenticación y launcher

| ID   | Descripción                                        | Depende de | Criterio de done                  | Estado |
| ---- | -------------------------------------------------- | ---------- | --------------------------------- | ------ |
| E2.1 | `auth.service` + `auth.routes`: login, logout, me. | E1         | Login devuelve cookie httpOnly    | Hecho  |
| E2.2 | Middleware `authenticate` y `requireRole`.         | E2.1       | 401 sin token, 403 rol incorrecto | Hecho  |
| E2.3 | Launcher con tarjetas POS.NET/RMS.NET según rol.   | E2.2       | Empleado no ve RMS                | Hecho  |
| E2.4 | Resolver tiendas por usuario (`usuario_tienda`).   | E2.1       | `/api/auth/me` incluye tiendas    | Hecho  |

### E3 — RMS catálogo

| ID   | Descripción                                                  | Depende de | Criterio de done                     | Estado |
| ---- | ------------------------------------------------------------ | ---------- | ------------------------------------ | ------ |
| E3.1 | CRUD de tiendas y asignación de usuarios.                    | E2         | Admin gestiona tiendas               | Hecho  |
| E3.2 | CRUD de productos con precio, costo y `stock_minimo` (CA1).  | E2         | Producto guardado con stock mínimo   | Hecho  |
| E3.3 | Búsqueda de productos por código, código de barras o nombre. | E3.2       | `GET /api/productos/buscar` responde | Hecho  |
| E3.4 | Ocultar costos al Empleado.                                  | E3.2       | Respuestas sin `costo` para Empleado | Hecho  |

### E4 — RMS stock

| ID   | Descripción                                              | Depende de | Criterio de done                 | Estado |
| ---- | -------------------------------------------------------- | ---------- | -------------------------------- | ------ |
| E4.1 | Consulta de `v_stock_actual` por tienda.                 | E1         | `GET /api/stock` correcto        | Hecho  |
| E4.2 | Consulta de `v_kardex` filtrable.                        | E1         | `GET /api/stock/kardex` correcto | Hecho  |
| E4.3 | Registro de ajustes (`ajuste_stock` + `detalle_ajuste`). | E1         | Ajuste afecta `v_stock_actual`   | Hecho  |

### E5 — POS

| ID   | Descripción                                                     | Depende de | Criterio de done                     | Estado |
| ---- | --------------------------------------------------------------- | ---------- | ------------------------------------ | ------ |
| E5.1 | Buscador/escáner con foco y Enter.                              | E2, E3     | Enter agrega al carrito              | Hecho  |
| E5.2 | Carrito, cantidades y total calculado.                          | E5.1       | Total = Σ cantidad × precio          | Hecho  |
| E5.3 | Cobro en efectivo y vuelto calculado (CA4).                     | E5.2       | Vuelto = recibido − total            | Hecho  |
| E5.4 | Venta transaccional con bloqueo y descuento de stock (CA2/CA3). | E5.3, E1   | Stock se refleja en `v_stock_actual` | Hecho  |
| E5.5 | Comprobante interno imprimible (CA4).                           | E5.4       | Ticket imprimible                    | Hecho  |

### E6 — RMS reportes

| ID   | Descripción                                | Depende de | Criterio de done                      | Estado |
| ---- | ------------------------------------------ | ---------- | ------------------------------------- | ------ |
| E6.1 | Reporte de ventas por día/periodo/tienda.  | E5.4       | Totales coinciden con `v_venta_total` | Hecho  |
| E6.2 | Reporte de stock bajo (`v_stock_bajo`).    | E4.1       | Lista productos ≤ mínimo              | Hecho  |
| E6.3 | Restringir reportes a Administrador (CA5). | E2.2       | Empleado recibe 403                   | Hecho  |

### E7 — MVP 2

| ID   | Descripción                         | Depende de | Criterio de done                   | Estado |
| ---- | ----------------------------------- | ---------- | ---------------------------------- | ------ |
| E7.1 | Compras + proveedores (suma stock). | E5         | Compra incrementa `v_stock_actual` | Hecho  |
| E7.2 | Pedidos a proveedores.              | E7.1       | CRUD de pedidos                    | Hecho  |
| E7.3 | Caja: apertura y cierre.            | E2         | Sesión de caja por tienda          | Hecho  |

### E8 — Pruebas

| ID   | Descripción                                                   | Depende de | Criterio de done   | Estado |
| ---- | ------------------------------------------------------------- | ---------- | ------------------ | ------ |
| E8.1 | Auth: login, logout, sin token, rol denegado.                 | E2         | Suite verde        | Hecho  |
| E8.2 | CA1–CA6 en integración.                                       | E3–E6      | Suite verde con DB | Hecho  |
| E8.3 | Verificación de esquema (18 tablas, 7 vistas, sin derivadas). | E1         | Aserciones pasan   | Hecho  |

### E9 — Documentación

| ID   | Descripción                                   | Depende de | Criterio de done                    | Estado |
| ---- | --------------------------------------------- | ---------- | ----------------------------------- | ------ |
| E9.1 | README con instalación, scripts y estructura. | E0         | README completo                     | Hecho  |
| E9.2 | `docs/01`–`05` y ADR-001–004.                 | E0         | Documentos coherentes con `spec.md` | Hecho  |

## Tabla académica (12 tareas / 33 puntos)

| Tarea | Descripción                                                   | Mapeo | Puntos |
| ----- | ------------------------------------------------------------- | ----- | -----: |
| T1    | Diseñar el modelo de datos normalizado (18 tablas, 7 vistas). | E1    |      4 |
| T2    | Implementar catálogo de productos, precios y stock mínimo.    | E3    |      3 |
| T3    | Implementar POS: búsqueda/escaneo, carrito y total.           | E5    |      4 |
| T4    | Implementar regla de descuento de stock y validación.         | E5    |      3 |
| T5    | Implementar pruebas de los criterios de aceptación.           | E8    |      3 |
| T6    | Documentar pruebas y resultados.                              | E8/E9 |      2 |
| T7    | Configurar proyecto, lint y entorno.                          | E0    |      2 |
| T8    | Implementar autenticación y launcher por rol.                 | E2    |      3 |
| T9    | Implementar stock actual y kardex.                            | E4    |      3 |
| T10   | Implementar reportes básicos.                                 | E6    |      2 |
| T11   | Preparar compras y proveedores (MVP 2).                       | E7    |      2 |
| T12   | Redactar documentación técnica y ADRs.                        | E9    |      2 |

**Total: 12 tareas, 33 puntos.** No agregar tareas académicas sin aprobación.

## Ajustes posteriores (catálogo y búsqueda)

| ID  | Descripción                                                                | Estado |
| --- | -------------------------------------------------------------------------- | ------ |
| A1  | Agregar `producto.imagen_url`, endpoint de subida y migración idempotente. | Hecho  |
| A2  | Permitir stock inicial por tienda al crear un producto.                    | Hecho  |
| A3  | Agregar búsqueda por código/nombre en Productos, Stock/Kardex y POS.       | Hecho  |
| A4  | Mostrar imágenes en Productos, POS, Dashboard y Stock/Kardex.              | Hecho  |
