---
description: Deriva o actualiza plan.md a partir de spec.md
agent: surtia-dev
---

Actualiza `plan.md` para cubrir: $ARGUMENTS

Reglas:

1. `spec.md` es la fuente de verdad; no contradigas sus decisiones.
2. Describe arquitectura, modelo de datos, API, flujos, transacciones, seguridad,
   pruebas, riesgos y ADRs afectados.
3. Mantén CommonJS, mysql2, zod, bcryptjs y JWT httpOnly.
4. No introduzcas tablas `stock`/`kardex` ni columnas derivadas.
5. Si falta una decisión, pregunta antes de escribir.
