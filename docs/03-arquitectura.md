# 03 — Arquitectura

## Vista general

```
public/ (login, launcher, POS.NET, RMS.NET)
        │ fetch /api (cookies)
src/routes → src/controllers → src/services → src/repositories → MySQL
```

## Responsabilidades

| Capa               | Responsabilidad                                             |
| ------------------ | ----------------------------------------------------------- |
| `public/`          | HTML/CSS/JS vanilla. Consumo de API. Sin lógica de negocio. |
| `src/routes`       | Declaración de endpoints, middlewares y validación.         |
| `src/controllers`  | Traducción HTTP <-> servicio.                               |
| `src/services`     | Reglas de negocio, transacciones, autorización de dominio.  |
| `src/repositories` | SQL parametrizado con `mysql2`.                             |
| MySQL/MariaDB      | 18 tablas + 7 vistas. Sin triggers ni procedimientos.       |

## Arranque

- `src/server.js` carga `src/app.js` y escucha en `PORT`.
- `src/app.js` monta helmet, morgan, cookie-parser, JSON, estáticos y rutas.
- `src/config/env.js` centraliza variables validadas.
- `src/db/pool.js` expone `pool`, `query` y `withTransaction`.

## POS.NET y RMS.NET

- Mismo backend; el rol determina rutas y tarjetas del launcher.
- POS consume `auth`, `productos/buscar`, `caja/actual`, `ventas`.
- RMS consume `productos`, `unidades`, `tiendas`, `stock`, `ventas`, `reportes`,
  `usuarios`, `proveedores`, `compras`, `pedidos` y `caja`.

## Transacciones

- `withTransaction(fn)` toma conexión del pool, hace `BEGIN/COMMIT/ROLLBACK`.
- Venta: bloquea `lote` con `FOR UPDATE`, consulta `v_stock_actual`, valida,
  inserta `venta` y `detalle_venta`.
- Compra: crea `compra` y `detalle_compra`; reutiliza o crea el `lote`.
  El stock sube por `v_kardex` (origen `COMPRA`).
- Pedido: crea `pedido_compra` y `detalle_pedido_compra`; al registrar la compra
  con `id_pedido`, el pedido pasa a `RECIBIDO`.
- Caja: bloquea la sesión abierta de la tienda con `FOR UPDATE` para evitar
  aperturas duplicadas; el cierre calcula el esperado con `v_caja_resumen`.
- Anulación: cambia `venta.estado` a `ANULADA`; `v_kardex` deja de contar la
  salida y el stock se repone sin escribir tablas de stock.
- Nunca se escribe en `stock`/`kardex` (son vistas).

## Seguridad

- JWT firmado, cookie httpOnly, `SameSite=Strict`, `Secure` en producción.
- `authenticate` adjunta `req.user`; `requireRole` restringe por rol.
- Validación de tienda contra `usuario_tienda`.
- `helmet`, rate limit de login, `morgan` sin datos sensibles.

## Frontend

- `public/shared/js/api.js`: fetch con cookies, manejo de 401, errores e iconos SVG.
- `public/shared/css/base.css`: tokens de color, tipografía, botones, cards, tablas,
  badges y componentes compartidos.
- POS: grilla de productos, panel de pedido, medios de pago, caja y ticket.
- RMS: sidebar, topbar, dashboard con KPIs y gráfico, tablas, formularios y filtros
  por tienda. Estilos en `public/rms/css/rms.css`.

## Configuración de agentes

`opencode.json` define `surtia-dev` como agente por defecto e instrucciones SDD.
Los subagentes (`spec-reviewer`, `db-designer`, `qa`) y comandos viven en
`.opencode/`. **Reiniciar opencode** tras cambiar `opencode.json`.
