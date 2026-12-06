# ADR-003 — Kardex y stock como vistas, no tablas

## Estado

Aceptado

## Contexto

El stock puede modelarse como una tabla mutable o derivarse de los movimientos.
Una tabla `stock` duplicaría información y podría desincronizarse de las ventas,
compras y ajustes.

## Decisión

- `v_kardex` unifica ventas (SALIDA), compras (ENTRADA) y ajustes (ENTRADA/SALIDA).
- `v_stock_actual` agrega los movimientos por tienda, lote y producto.
- `v_stock_bajo` compara con `producto.stock_minimo`.
- **No** existen tablas `stock` ni `kardex`.

## Consecuencias

- Positivas: una sola fuente de verdad; el stock siempre cuadra con los documentos.
- Negativas: las vistas pueden costar más con mucho volumen; se mitiga con índices
  (`venta(id_tienda, fecha_hora)`, `lote(id_producto)`) y filtros por tienda.
- La validación de stock en venta usa `SELECT ... FOR UPDATE` sobre `lote` y
  consulta `v_stock_actual` dentro de la transacción.

## Alternativas consideradas

- Tabla `stock` con triggers: descartado (reglas fuera de triggers).
- Tabla `kardex` con saldo: descartado (columna derivada).
