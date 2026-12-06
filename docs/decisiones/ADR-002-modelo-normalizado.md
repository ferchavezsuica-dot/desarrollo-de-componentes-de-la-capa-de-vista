# ADR-002 — Modelo normalizado de 18 tablas y 7 vistas

## Estado

Aceptado

## Contexto

El Alcance anterior definía 13 tablas. POS y RMS requieren detalle de ventas,
compras, pedidos, ajustes, lotes, caja y multi-tienda. Guardar totales o
movimientos duplicados generaría inconsistencias.

## Decisión

Adoptar un modelo en 1FN/2FN/3FN con **18 tablas base y 7 vistas**. No almacenar
columnas derivadas (`total`, `subtotal`, `vuelto`, `saldo`). Mantener catálogos
separados y detalles por documento.

## Consecuencias

- Positivas: integridad, trazabilidad y cálculo único de totales/stock.
- Negativas: más tablas que el Alcance antiguo y consultas con JOIN/vistas.
- Nota: los documentos académicos se corregirán después; no se modifican ahora.

## Alternativas consideradas

- 13 tablas con totales almacenados: descartado por redundancia y riesgo de deriva.
- Modelo NoSQL: descartado por el requisito relacional y de normalización.
