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

- **MVP 1:** autenticación, launcher, catálogo con imágenes, unidades, tiendas,
  stock inicial por tienda, stock/kardex, ajustes, POS con efectivo, reportes y usuarios.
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
- Buscador de productos por código/nombre en Productos, Stock/Kardex y POS.
- Imágenes de producto y stock inicial por tienda al crear un producto.
- Tokens y componentes compartidos en `public/shared/css/base.css`; estilos
  específicos en `public/rms/css/rms.css` y `public/pos/css/pos.css`.

## Repositorio y CI

- Repositorio: <https://github.com/ferchavezsuica-dot/desarrollo-de-componentes-de-la-capa-de-vista>
- Workflow: `.github/workflows/ci.yml`
- En cada push o pull request a `main` se ejecuta: `npm ci`, `npm run lint`,
  `npm run format:check`, `npm run db:setup` y `npm test` con MariaDB 11.
- Estado local verificado: **60 pruebas** (53 de integración + 7 unitarias).
- `.env` no se versiona; solo se publica `.env.example`.

## Compartir con compañeros

El túnel **no arranca la aplicación**: solo expone un servidor que ya está
corriendo. Primero verifica en la máquina que va a compartir:

```bash
npm start
curl http://localhost:3000/api/health
```

Debe responder `{"status":"ok",...}`. Si no responde, revisa MariaDB/MySQL,
`.env` y `npm run db:setup` antes de crear el túnel.

### Opción recomendada: Cloudflare Tunnel

Instala `cloudflared`:

- Fedora/Linux: descarga el binario desde
  <https://github.com/cloudflare/cloudflared/releases> o usa el paquete de tu
  distribución.
- macOS: `brew install cloudflared`
- Windows: `winget install --id Cloudflare.cloudflared`

Luego ejecuta, con la app ya corriendo:

```bash
cloudflared tunnel --url http://localhost:3000
```

Cloudflare mostrará una URL similar a
`https://nombre-aleatorio.trycloudflare.com`. Comparte esa URL.

### Alternativa: túnel SSH de localhost.run

```bash
ssh -R 80:localhost:3000 nokey@localhost.run
```

Muestra una URL similar a `https://xxxxxxxx.app.lhr.life`. Es más lento y la
URL cambia al reconectar.

### Consideraciones

- La computadora debe permanecer encendida y con `npm start` ejecutándose.
- Si el túnel muestra `no tunnel`, `502` o `connection refused`, la app no está
  corriendo en `localhost:3000` o la base de datos no está disponible.
- La URL cambia al cerrar el túnel. Para una URL estable se necesita un túnel
  con nombre de Cloudflare, un dominio propio o desplegar en un hosting.
- Todos usan la misma base de datos. Para pruebas, usa una base descartable o
  `npm run db:reset` si no necesitas los datos actuales.
- No compartas `.env` ni abras la base de datos a Internet.

## Informe actualizado

- `docs/informe_actualizado.md`: fuente completa del informe con los cambios del
  proyecto.
- `docs/Informe_Individual_parcial_definitivo_actualizado.docx`: versión DOCX de
  contenido generada desde el Markdown.
- `docs/informe_cambios.md`: registro de cambios aplicados y pendientes reales.
- `docs/media/`: figuras del informe.
- El `.docx` original **no** se modificó.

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
├─ .github/workflows/   CI con MariaDB, lint, formato y pruebas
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
- `docs/prompt_actualizacion_informe.md`
- `docs/informe_actualizado.md`
- `docs/informe_cambios.md`
- `docs/decisiones/ADR-001..004`

## Nota

SURTIA se construyó siguiendo `spec.md -> plan.md -> tasks.md`. Los módulos
MVP 1 y MVP 2 están implementados y cubiertos por pruebas. Los documentos
`.docx` académicos **no** se modifican.
