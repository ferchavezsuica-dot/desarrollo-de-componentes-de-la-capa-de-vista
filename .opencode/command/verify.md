---
description: Verifica CA, lint, tests y esquema de SURTIA
agent: qa
---

Verifica el estado de SURTIA para: $ARGUMENTS

Ejecuta y reporta:

1. `npm run lint`
2. `npm test`
3. Si hay DB: `SHOW TABLES` (18), `SHOW FULL TABLES WHERE Table_type='VIEW'` (7).
4. Confirma que no existen tablas `stock`/`kardex` ni columnas
   `total`/`subtotal`/`vuelto`/`saldo`.
5. Verifica CA1–CA6 con sus pruebas.
6. Confirma que no existe "Product Owner" y que no se tocaron los `.docx`.

Devuelve un informe con comandos, resultados y bloqueos.
