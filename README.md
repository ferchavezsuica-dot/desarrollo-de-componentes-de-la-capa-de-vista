# SURTIA

Suite de gestión para tiendas de abarrotes compuesta por dos módulos que
comparten backend y base de datos:

- **POS.NET** — caja / punto de venta (venta, carrito, efectivo, vuelto,
  Yape/Plin/tarjeta, comprobante interno).
- **RMS.NET** — back office (catálogo, unidades, tiendas, stock/kardex, ajustes,
  ventas, reportes, usuarios, compras, proveedores, pedidos y caja).

Flujo: `login -> launcher con dos tarjetas -> módulo`. Las tarjetas se muestran
según el rol (**ADMINISTRADOR** / **EMPLEADO**).

## Alcance implementado

- **MVP 1:** autenticación, launcher, catálogo, unidades, tiendas, stock/kardex,
  ajustes, POS con efectivo, reportes y usuarios.
- **MVP 2:** proveedores, compras con lotes, pedidos a proveedores, caja
  (apertura/cierre), Yape/Plin/tarjeta y anulación total de ventas con reposición
  de stock.
- El comprobante es interno, no fiscal. La devolución implementada es la
  anulación completa de una venta (no devoluciones parciales).

## Interfaz

- Diseño responsive tipo dashboard SaaS: sidebar oscuro, topbar con búsqueda,
  tarjetas KPI y tablas limpias.
- POS con grilla de productos, panel de pedido, medios de pago y ticket.
- RMS con dashboard de inventario, gráfico de entradas/salidas y estados
  `Óptimo`, `Por vencer`, `Vencido` y `Stock bajo`.
- Tokens y componentes compartidos en `public/shared/css/base.css`; estilos
  específicos en `public/rms/css/rms.css` y `public/pos/css/pos.css`.

## Requisitos

- Node.js 22+
- MySQL 8 o MariaDB 10.6+
- npm 10+

## Instalación

```bash
cp .env.example .env      # ajustar credenciales de DB y JWT_SECRET
npm install
npm run db:setup          # crea base de datos, esquema y datos de ejemplo
npm run dev               # http://localhost:3000
```

Credenciales de ejemplo (seed):

| Usuario       | Email                   | Contraseña    | Rol           |
| ------------- | ----------------------- | ------------- | ------------- |
| Administrador | `admin@surtia.local`    | `admin123`    | ADMINISTRADOR |
| Empleado      | `empleado@surtia.local` | `empleado123` | EMPLEADO      |

> El seed usa hashes bcrypt de estas contraseñas. Cambiar en producción.

## Scripts

| Comando                    | Descripción                                                    |
| -------------------------- | -------------------------------------------------------------- |
| `npm run dev`              | Servidor con recarga (`node --watch`)                          |
| `npm start`                | Servidor de producción                                         |
| `npm run db:setup`         | Crea DB, aplica `db/schema.sql` y `db/seed.sql`                |
| `npm run db:reset`         | Elimina y recrea la base de datos                              |
| `npm run lint`             | ESLint                                                         |
| `npm run format`           | Prettier                                                       |
| `npm test`                 | Vitest (unitarias siempre; integración con `SURTIA_TEST_DB=1`) |
| `npm run test:integration` | Solo integración contra DB real                                |
| `npm run test:coverage`    | Cobertura                                                      |

## Estructura

```
surtia/
├─ opencode.json        Configuración de opencode (agentes/comandos/skills)
├─ AGENTS.md            Reglas para agentes
├─ spec.md              Fuente de verdad del producto
├─ plan.md              Plan técnico
├─ tasks.md             Tareas y trazabilidad académica
├─ docs/                Requisitos, modelo, arquitectura, API, pruebas, ADRs
├─ db/                  schema.sql, seed.sql, setup.js
├─ src/                 Backend Express (rutas, controladores, servicios, repos)
├─ public/              Frontend vanilla (launcher, POS.NET, RMS.NET)
└─ tests/               Unitarias e integración (Vitest + Supertest)
```

## Modelo de datos

18 tablas base + 7 vistas. **No** existen tablas `stock` ni `kardex`: el stock se
calcula con `v_stock_actual` y los movimientos con `v_kardex`. Tampoco se guardan
`total`, `subtotal`, `vuelto` ni `saldo`.

## Seguridad

JWT en cookie httpOnly (`SameSite=Strict`), bcryptjs, helmet y rate limit en login.
El Empleado no accede a RMS, costos ni reportes.

## Documentación

- `docs/01-requisitos.md`
- `docs/02-modelo-datos.md`
- `docs/03-arquitectura.md`
- `docs/04-api.md`
- `docs/05-pruebas.md`
- `docs/decisiones/ADR-001..004`

## Nota

SURTIA se construyó siguiendo `spec.md -> plan.md -> tasks.md`. Los módulos
MVP 1 y MVP 2 están implementados y cubiertos por pruebas. Los documentos
`.docx` académicos **no** se modifican.
