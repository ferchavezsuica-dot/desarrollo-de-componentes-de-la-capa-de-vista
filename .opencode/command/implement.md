---
description: Implementa una tarea atómica de tasks.md respetando spec.md
agent: surtia-dev
---

Implementa la tarea: $ARGUMENTS

Procedimiento:

1. Lee `AGENTS.md`, `spec.md`, `plan.md`, `tasks.md` y el código relacionado.
2. Implementa en la capa correcta (vista, ruta/controlador, servicio, repositorio).
3. Valida con zod; errores `{ error: "mensaje" }`.
4. Si la tarea toca ventas, usa transacción y `SELECT ... FOR UPDATE` sobre `lote`.
5. No expongas costos al EMPLEADO.
6. Ejecuta `npm run lint` y `npm test`.
7. Actualiza el estado en `tasks.md` y resume los archivos tocados.

Si falta una decisión, detente y pregunta.
