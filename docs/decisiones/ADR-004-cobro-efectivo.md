# ADR-004 — Cobro en efectivo con vuelto calculado y comprobante interno

## Estado

Aceptado

## Contexto

MVP 1 debe permitir cobrar en caja. Existen varios medios de pago, pero el
alcance inicial pide solo efectivo. El vuelto es un valor derivado y el
comprobante no es fiscal.

## Decisión

- MVP 1 cobra con `medio_pago = EFECTIVO`; la tabla `medio_pago` ya siembra
  EFECTIVO, YAPE, PLIN y TARJETA para MVP 2.
- Se guarda `venta.monto_recibido`; **no** se guarda `vuelto`.
- El vuelto se calcula como `monto_recibido - total` y se devuelve en la respuesta.
- Se exige `monto_recibido >= total`; si no, `400`.
- Se genera un `numero_comprobante` interno único por tienda y un ticket imprimible.
- No se emiten boletas ni facturas fiscales. Si se solicitan, preguntar antes.

## Consecuencias

- Positivas: simple, auditable y compatible con el modelo sin columnas derivadas.
- Negativas: el vuelto debe recalcularse en cada lectura; no hay pago mixto.
- MVP 2 ampliará a Yape/Plin/tarjeta y devoluciones.

## Alternativas consideradas

- Guardar `vuelto`: descartado por ser columna derivada.
- Comprobante fiscal: fuera de alcance.
