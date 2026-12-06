# AGENTS.md — Reglas de SURTIA

SURTIA es una suite compuesta por **POS.NET** (caja / punto de venta) y **RMS.NET**
(back office). Ambos módulos comparten el mismo backend y la misma base de datos.

## Orden de lectura obligatorio

1. `AGENTS.md` (este archivo)
2. `spec.md`
3. `plan.md`
4. `tasks.md`
5. `docs/`

## Fuente de verdad

`spec.md` > `plan.md` > `tasks.md` > `docs/`.

Si el código y `spec.md` no coinciden, gana `spec.md`. No cambies `spec.md`,
`plan.md` ni `tasks.md` sin aprobación explícita del usuario.

## Reglas de dominio

- Roles: **ADMINISTRADOR** y **EMPLEADO**. No existe el cargo "Product Owner".
- "Encargado" se modela como ADMINISTRADOR con acceso a una tienda.
- ADMINISTRADOR: RMS, reportes, configuración y puede usar POS.
- EMPLEADO: POS y consulta de stock; no ve costos ni reportes.
- No implementar guías de remisión, facturas ni boletas fiscales.
- No agregar historias de usuario ni alcance sin aprobación.
- El comprobante es **interno**, no fiscal. Si se pide boleta fiscal, preguntar antes.
- "Vuelto" es el cambio de efectivo. No hay devoluciones en MVP 1.
- "Pedidos" son pedidos a proveedores y pertenecen a MVP 2.

## Stack

- Node.js 22, Express 4, MySQL/MariaDB, HTML/CSS/JS vanilla.
- CommonJS (`require` / `module.exports`). Sin TypeScript, React ni frameworks frontend.
- Vitest + Supertest, ESLint + Prettier.

## Arquitectura (3 capas)

```
public/            -> vista (HTML/CSS/JS vanilla)
src/routes + controllers -> borde HTTP
src/services       -> reglas de negocio
src/repositories   -> acceso a datos (mysql2)
MySQL/MariaDB      -> 18 tablas + 7 vistas
```

- Las reglas de negocio viven en `src/services`. **Nada** en triggers ni procedimientos.
- La base está normalizada: **18 tablas base y 7 vistas**.
- No crear tablas `stock` ni `kardex`. Usar `v_stock_actual`, `v_kardex`, `v_stock_bajo`.
- No guardar columnas derivadas `total`, `subtotal`, `vuelto` ni `saldo`.
- `stock_minimo` vive en `producto`.
- `usuario_tienda` resuelve el multi-tienda (N:M).
- Toda venta va en transacción y bloquea los `lote` con `SELECT ... FOR UPDATE`.

## Comandos

| Comando                    | Uso                           |
| -------------------------- | ----------------------------- |
| `npm run dev`              | servidor con `--watch`        |
| `npm start`                | servidor                      |
| `npm run db:setup`         | crea esquema + seed           |
| `npm run db:reset`         | borra y recrea esquema + seed |
| `npm run lint`             | ESLint                        |
| `npm run format`           | Prettier                      |
| `npm test`                 | Vitest                        |
| `npm run test:integration` | integración con DB real       |

## Convenciones

- Archivos en **kebab-case**; tablas/columnas en **snake_case**.
- Rutas HTTP bajo `/api`.
- Validación de entrada con **zod**.
- Errores JSON con forma `{ "error": "mensaje" }`.
- Código sin comentarios innecesarios; nombres autoexplicativos.

## Seguridad

- JWT en cookie **httpOnly**, `SameSite=Strict`, `Secure` en producción.
- Contraseñas con **bcryptjs**.
- `helmet`, rate limit en login.
- Autorización por rol en cada ruta.
- Nunca exponer `costo` ni reportes al EMPLEADO.

## POS.NET

Teclado primero: foco en código de barras, Enter agrega, búsqueda por código/nombre,
carrito, total, efectivo, vuelto, confirmar e imprimir comprobante.

## RMS.NET

Formularios, tablas, filtros por tienda y reportes. Dashboard con accesos a
productos, stock/kardex, ventas, reportes, usuarios; MVP 2: compras, pedidos,
proveedores y caja.

## Definición de Done

1. La tarea está implementada según `spec.md`.
2. `npm test` pasa.
3. `npm run lint` pasa.
4. Los criterios de aceptación (CA) están verificados.
5. `tasks.md` actualizado.

## Prohibido

- `rm -rf`, `sudo`, commits automáticos, Docker por defecto.
- Modificar los archivos `.docx` del proyecto académico.
- Inventar requisitos. **Si falta una decisión, preguntar.**
