---
name: sdd-workflow
description: Flujo Spec-Driven Development de SURTIA (spec -> plan -> tasks -> implement -> verify). Úsala al iniciar o planificar trabajo.
---

# SDD en SURTIA

## Orden

1. **spec.md** — qué y por qué. Fuente de verdad. No se cambia sin aprobación.
2. **plan.md** — cómo (arquitectura, API, transacciones, riesgos).
3. **tasks.md** — tareas atómicas con criterio de done y estado.
4. **implement** — código por capas.
5. **verify** — lint, tests, CA, esquema.

## Reglas de precedencia

`spec.md` > `plan.md` > `tasks.md` > `docs/`.

Si el código contradice `spec.md`, se corrige el código. Si falta una decisión,
se pregunta; no se inventa.

## Ciclo por tarea

1. Elegir una tarea atómica de `tasks.md`.
2. Marcar `En progreso`.
3. Leer código existente y contratos.
4. Implementar (servicio + repositorio + ruta + vista + prueba).
5. Ejecutar `npm run lint` y `npm test`.
6. Verificar el criterio de done.
7. Marcar `Hecho` y anotar hallazgos.

## Prohibiciones

- No agregar HU ni alcance fiscal sin aprobación.
- No modificar `.docx`.
- No hacer commits automáticos.
- No usar `sudo`, `rm -rf` ni Docker por defecto.

## Comandos de apoyo

`/spec`, `/plan`, `/tasks`, `/implement`, `/verify`, `/adr`.
