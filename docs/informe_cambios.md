# Cambios aplicados al informe

Este documento resume la actualización del informe individual a partir de la
plantilla `Informe_Individual_parcial_definitivo.docx`. El `.docx` original no se
modificó; la versión actualizada se generó como copia.

## Archivos generados

- `docs/informe_actualizado.md`: fuente Markdown completa del informe actualizado.
- `docs/Informe_Individual_parcial_definitivo_actualizado.docx`: versión DOCX de
  contenido generada desde el Markdown.
- `docs/media/`: figuras extraídas del informe original para conservar las
  imágenes en la versión Markdown/DOCX.
- `docs/pandoc-table-widths.lua`: ajuste de anchos de tabla usado al generar el
  DOCX.

## Secciones actualizadas

| Sección               | Cambio                                                                                                                                                                                                                     |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Resumen               | Se actualizó el estado del proyecto: MVP 1 y MVP 2 implementados, SURTIA, 18 tablas/7 vistas, rediseño de 15 pantallas, imágenes de productos, stock inicial por tienda y 60 pruebas.                                      |
| Introducción          | Se cambió el tiempo verbal a pasado y se describió la implementación real con HTML/CSS/JS vanilla, Node.js/Express y MySQL/MariaDB.                                                                                        |
| 2. Requisitos         | Se marcaron RF01–RF06 como implementados, se agregó el alcance MVP 2 y se actualizó la Tabla 1 con estado y evidencia. Se corrigió la frase que dejaba pendientes las historias de proveedores, compras y ajuste de stock. |
| 3.1 Lean Inception    | Se actualizó el estado de MVP 1 y MVP 2; F3 incluye proveedores, compras, pedidos y caja; alertas de stock bajo implementadas.                                                                                             |
| 3.2 Arquitectura      | Se describió la implementación real por carpetas (`public`, `routes`, `controllers`, `services`, `repositories`), las transacciones, FEFO, vistas y ausencia de triggers.                                                  |
| 3.3 Tecnologías       | Se actualizaron las Tablas 2 y 3 con Express, mysql2, Zod, JWT, bcryptjs, helmet, rate limit, Vitest, Supertest, ESLint y Prettier.                                                                                        |
| 3.4 Retroalimentación | Se actualizó con aprendizajes de implementación, pruebas y pendientes de rendimiento.                                                                                                                                      |
| 4.1 Rol en el equipo  | Se amplió el aporte real como Arquitecto de Software sin atribuir trabajo de otros.                                                                                                                                        |
| 4.2 Metas personales  | Se actualizó la Tabla 5 con estado y evidencia; la meta de ceremonias Scrum quedó como parcial por falta de registro.                                                                                                      |
| 5.2 y 5.3 Fuentes     | Se agregó una fila de documentación técnica y referencias oficiales de las tecnologías usadas.                                                                                                                             |

## Datos usados como evidencia

- 14 historias de usuario / 69 puntos.
- MVP 1 y MVP 2 implementados.
- 18 tablas base + 7 vistas.
- 60 pruebas: 53 de integración + 7 unitarias.
- 15 pantallas: login, launcher, POS.NET y 12 de RMS.NET.
- Lint y formato sin errores.
- MariaDB 12.3.2 usada en la verificación.

## Ajustes posteriores

- Se agregó `producto.imagen_url` y un endpoint admin para subir imágenes JPG/PNG/WebP de hasta 2 MB.
- El formulario de producto permite seleccionar imagen, previsualizarla y quitarla antes de guardar.
- Al crear un producto se exige al menos una tienda con cantidad inicial; se registra mediante `ajuste_stock` y `detalle_ajuste`.
- La búsqueda por código/nombre está en Productos, Stock/Kardex y POS.
- El buscador del topbar de RMS se oculta fuera de Productos y Stock/Kardex.
- Se actualizaron las pruebas a 60 (53 de integración + 7 unitarias).

## Pendientes reales

- Medición formal del tiempo de respuesta de 2 segundos (RNF01).
- Validación de métricas de tiempo y costo con usuarios del negocio.
- Evidencia de todas las ceremonias Scrum (Daily, revisión y retrospectiva).
- Devoluciones parciales y documentos fiscales fuera de alcance.

## Nota sobre formato

La versión DOCX se generó con Pandoc a partir del contenido actualizado. Para una
entrega que exija replicar exactamente la carátula, estilos y saltos de página de
la plantilla original, se debe trasladar el contenido de `informe_actualizado.md`
a una copia de la plantilla en Word. El archivo original permanece intacto.
