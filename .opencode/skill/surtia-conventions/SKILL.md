---
name: surtia-conventions
description: Convenciones de código, datos, API y seguridad de SURTIA. Úsala al escribir o revisar cualquier archivo del proyecto.
---

# Convenciones de SURTIA

## Lenguaje y estilo

- CommonJS: `require` / `module.exports`. Nada de ESM en `src/`.
- Node.js 22. Sin TypeScript, React ni frameworks de frontend.
- Archivos en **kebab-case** (`venta.service.js`).
- Funciones y variables en **camelCase**; constantes en `UPPER_SNAKE_CASE`.
- Sin comentarios obvios; documenta solo decisiones no evidentes.
- Async/await; captura de errores con `asyncHandler`.

## Base de datos

- Tablas y columnas en **snake_case**.
- 18 tablas base + 7 vistas. No crear `stock` ni `kardex`.
- No almacenar `total`, `subtotal`, `vuelto` ni `saldo`.
- `stock_minimo` en `producto`.
- Dinero: `DECIMAL(12,2)`; cantidades: `DECIMAL(12,3)`.
- `precio_unitario` y `costo_unitario` son históricos.
- Multi-tienda mediante `usuario_tienda` y FK compuestas.

## API

- Rutas bajo `/api`, sustantivos en plural.
- JSON en minúsculas con `snake_case` para campos de datos.
- Error uniforme: `{ "error": "mensaje" }`.
- Códigos: 200/201 OK, 400 validación, 401 sin sesión, 403 sin permiso,
  404 no encontrado, 409 conflicto (stock), 500 inesperado.
- Validación con zod en `src/validators`.

## Capas

- `routes` define endpoints y middlewares.
- `controllers` traduce HTTP <-> servicio.
- `services` contiene reglas de negocio y transacciones.
- `repositories` ejecuta SQL con `mysql2`.
- Nunca SQL de negocio en controladores ni vistas.

## Seguridad

- JWT en cookie httpOnly, `SameSite=Strict`, `Secure` en producción.
- bcryptjs para contraseñas.
- `helmet`, rate limit en login.
- Autorización por rol; el EMPLEADO nunca recibe `costo`.
- No registrar secretos ni contraseñas en logs.

## POS vs RMS

- POS: teclado/escáner primero, Enter agrega, total y vuelto visibles.
- RMS: formularios, tablas, filtros por tienda, responsive.
