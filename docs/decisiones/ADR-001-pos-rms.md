# ADR-001 — POS.NET y RMS.NET comparten backend y base de datos

## Estado

Aceptado

## Contexto

SURTIA necesita una caja (POS.NET) y un back office (RMS.NET). Podrían ser dos
aplicaciones independientes, pero comparten catálogo, stock, ventas y usuarios.

## Decisión

Una sola aplicación Express con dos vistas (`public/pos`, `public/rms`) y una sola
base de datos. El launcher muestra las tarjetas según el rol. La separación es de
interfaz y de autorización, no de despliegue.

## Consecuencias

- Positivas: una fuente de verdad para stock y ventas; menos duplicación; un solo
  despliegue y una sola migración.
- Negativas: acoplamiento de despliegue; hay que cuidar el aislamiento por rol
  (el EMPLEADO no debe ver RMS ni costos).
- Mitigación: `requireRole` en el backend y renderizado condicional en el frontend.

## Alternativas consideradas

- Dos servicios con dos bases: descartado por la consistencia de stock.
- Microservicios: sobredimensionado para el alcance académico y MVP.
