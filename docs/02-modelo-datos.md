# 02 — Modelo de datos

18 tablas base + 7 vistas. DDL en `db/schema.sql`; datos de ejemplo en `db/seed.sql`.

## Tablas base

|   # | Tabla                   | Propósito                                     | Claves relevantes                    |
| --: | ----------------------- | --------------------------------------------- | ------------------------------------ |
|   1 | `rol`                   | Perfiles ADMINISTRADOR/EMPLEADO               | `nombre` UQ                          |
|   2 | `tienda`                | Matriz y sucursales                           | `nombre` UQ                          |
|   3 | `usuario`               | Cuentas de acceso                             | `email` UQ; FK `id_rol`              |
|   4 | `usuario_tienda`        | N:M usuario–tienda                            | PK `(id_usuario, id_tienda)`         |
|   5 | `unidad_medida`         | UNIDAD, CAJA, KG                              | `nombre` UQ                          |
|   6 | `producto`              | Catálogo, precio, costo, stock mínimo, imagen | `codigo` UQ; `codigo_barras` UQ      |
|   7 | `lote`                  | Lotes y vencimientos                          | UQ `(id_producto, codigo_lote)`      |
|   8 | `proveedor`             | Proveedores                                   | `ruc` UQ                             |
|   9 | `medio_pago`            | EFECTIVO, YAPE, PLIN, TARJETA                 | `nombre` UQ                          |
|  10 | `caja_sesion`           | Apertura/cierre de caja                       | UQ `(id_caja_sesion, id_tienda)`     |
|  11 | `venta`                 | Cabecera de venta                             | UQ `(id_tienda, numero_comprobante)` |
|  12 | `detalle_venta`         | Líneas de venta                               | UQ `(id_venta, id_lote)`             |
|  13 | `ajuste_stock`          | Cabecera de ajuste                            | FK compuesta usuario–tienda          |
|  14 | `detalle_ajuste`        | Líneas de ajuste                              | UQ `(id_ajuste, id_lote, tipo)`      |
|  15 | `pedido_compra`         | Pedido a proveedor (MVP 2)                    | FK proveedor, usuario–tienda         |
|  16 | `detalle_pedido_compra` | Líneas de pedido                              | UQ `(id_pedido, id_producto)`        |
|  17 | `compra`                | Cabecera de compra (MVP 2)                    | FK proveedor, pedido, usuario–tienda |
|  18 | `detalle_compra`        | Líneas de compra                              | UQ `(id_compra, id_lote)`            |

## Vistas

| Vista            | Propósito                                                         |
| ---------------- | ----------------------------------------------------------------- |
| `v_kardex`       | Movimientos unificados: VENTA (SALIDA), COMPRA (ENTRADA), AJUSTE. |
| `v_stock_actual` | Stock por tienda, lote y producto.                                |
| `v_stock_bajo`   | Productos con cantidad ≤ `stock_minimo`.                          |
| `v_venta_total`  | Total por venta confirmada.                                       |
| `v_compra_total` | Total por compra registrada.                                      |
| `v_pedido_total` | Total estimado por pedido.                                        |
| `v_caja_resumen` | Resumen de caja con ventas en efectivo.                           |

## Normalización

- **1FN**: detalles separados por documento; sin grupos repetidos.
- **2FN**: claves de negocio únicas en los detalles.
- **3FN**: catálogos (`rol`, `tienda`, `unidad_medida`, `proveedor`, `medio_pago`)
  sin dependencias transitivas.
- Sin columnas derivadas almacenadas (`total`, `subtotal`, `vuelto`, `saldo`).
- `stock` y `kardex` son **vistas**, no tablas.
- `usuario_tienda` resuelve multi-tienda con FK compuestas.
- `precio_unitario`/`costo_unitario` son históricos; `producto.precio`/`costo` vigentes.
- `producto.imagen_url` guarda la ruta de la imagen o `NULL`; las imágenes se sirven desde `public/uploads/productos/`.

## Reglas de integridad

- Toda venta/compra/ajuste/caja valida `(id_usuario, id_tienda)` contra `usuario_tienda`.
- `detalle_venta.cantidad > 0`, `precio_unitario >= 0`.
- `detalle_compra.cantidad > 0`, `costo_unitario >= 0`.
- `detalle_ajuste.cantidad > 0`.
- `detalle_pedido_compra.cantidad > 0`, `costo_unitario_estimado >= 0`.

## Stock inicial

Se carga con `ajuste_stock` (motivo `CORRECCION`) + `detalle_ajuste` (tipo
`ENTRADA`). No se inserta en ninguna tabla `stock`. Al crear un producto se puede
registrar stock inicial por tienda; cada tienda genera su ajuste y su detalle de
entrada, reutilizando o creando el lote indicado.
