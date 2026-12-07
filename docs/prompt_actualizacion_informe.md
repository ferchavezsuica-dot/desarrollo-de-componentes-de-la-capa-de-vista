# Prompt para actualizar el Informe Individual con los cambios finales de SURTIA

## Rol

Actúa como redactor técnico y revisor académico. Tu tarea es actualizar el informe
individual del proyecto **SURTIA** para que refleje el estado real y final del
desarrollo, manteniendo la estructura, el tono académico, el formato y las citas
del documento original.

## Archivo y plantilla de referencia

- Usa como plantilla el archivo `Informe_Individual_parcial_definitivo.docx`.
- Trabaja sobre una copia: `Informe_Individual_parcial_definitivo_actualizado.docx`.
- **No modifiques el archivo original.**
- Conserva la carátula, el logo, los estilos, las figuras, las tablas, la
  numeración y las referencias existentes.
- La estructura obligatoria del informe es:
  1. Resumen
  2. Introducción
  3. 1. Problema y causas raíz
     - 1.1 Contexto del caso
     - 1.2 Diagrama de Ishikawa
     - Lectura del diagrama
     - 1.3 Perfiles de usuario
     - 1.4 Retroalimentación personal
  4. 2. Requisitos funcionales y no funcionales
     - 2.1 Relación entre las causas raíz y los requisitos
     - 2.2 Retroalimentación personal
  5. 3. Arquitectura técnica y justificación de tecnologías
     - 3.1 Solución propuesta: Lean Inception
     - 3.2 Arquitectura de tres capas
     - 3.3 Tecnologías del proyecto
     - 3.4 Retroalimentación personal
  6. 4. Reflexión personal: metas y rol en el equipo
     - 4.1 Rol en el equipo
     - 4.2 Metas personales
  7. 5. Redacción, fuentes y citas
     - 5.1 Criterios de redacción y citación
     - 5.2 Fuentes consultadas
     - 5.3 Referencias

No crees secciones de nivel 1 nuevas. Si necesitas una tabla adicional, insértala
dentro de una sección existente y renumera todas las tablas y referencias
afectadas.

## Contexto real del proyecto

El proyecto pasó de ser una propuesta a una implementación funcional. Estos datos
deben reflejarse en el informe:

### Estado general

- **MVP 1 implementado:** autenticación, launcher, catálogo de productos,
  unidades de medida, tiendas, stock/kardex, ajustes de stock, POS con efectivo,
  reportes, usuarios, roles y asignación de tiendas.
- **MVP 2 implementado:** proveedores, compras con lotes, pedidos a proveedores,
  caja con apertura/cierre y resumen, pagos con Yape/Plin/tarjeta y anulación
  total de ventas con reposición de stock.
- **Alcance no implementado:** documentos fiscales (guías de remisión, facturas,
  boletas), devoluciones parciales y cualquier funcionalidad fuera de los
  requisitos aprobados.
- La aplicación se llama **SURTIA** y está compuesta por **POS.NET** (caja) y
  **RMS.NET** (back office), compartiendo backend y base de datos.
- Se mantuvo el stack **HTML, CSS y JavaScript vanilla**; no se migró a React,
  TypeScript ni frameworks frontend. El rediseño visual se inspiró en plantillas
  de dashboard y POS, pero no incorpora dependencias de esas plantillas.

### Modelo de datos

- **18 tablas base y 7 vistas**, sin tablas `stock` ni `kardex`.
- El stock se calcula con `v_stock_actual`; los movimientos con `v_kardex`; las
  alertas con `v_stock_bajo`; los totales con `v_venta_total`, `v_compra_total`,
  `v_pedido_total` y `v_caja_resumen`.
- No se guardan columnas derivadas `total`, `subtotal`, `vuelto` ni `saldo`.
- `stock_minimo` vive en `producto`.
- `usuario_tienda` resuelve la relación N:M entre usuarios y tiendas.
- Las ventas usan transacción y bloqueo `SELECT ... FOR UPDATE` sobre los lotes,
  con asignación FEFO (primero vence, primero sale).
- Las compras reutilizan el lote si existe o lo crean; el stock sube por
  `v_kardex`.
- Los pedidos usan estados `BORRADOR`, `ENVIADO`, `RECIBIDO` y `CANCELADO`; al
  registrar una compra vinculada, el pedido pasa a `RECIBIDO`.
- La caja usa `caja_sesion`; una tienda no puede tener dos cajas abiertas.
- La anulación de una venta cambia su estado a `ANULADA`; el stock se repone
  porque `v_kardex` excluye ventas anuladas.
- El seed es idempotente e incluye roles, tiendas, usuarios, unidades, productos,
  proveedor, medios de pago y stock inicial mediante un ajuste.

### Backend y arquitectura

- **Node.js 22 + Express 4 + MySQL/MariaDB**, con `mysql2`.
- Arquitectura de tres capas implementada en carpetas:
  - `public/` para la vista.
  - `src/routes` y `src/controllers` para el borde HTTP.
  - `src/services` para reglas de negocio y transacciones.
  - `src/repositories` para acceso a datos con SQL parametrizado.
- Validación de entrada con **Zod**.
- Autenticación con **JWT en cookie httpOnly**, `SameSite=Strict`, `secure` en
  producción.
- Contraseñas con **bcryptjs**.
- Seguridad con **helmet**, rate limit en login y autorización por rol.
- Roles: **ADMINISTRADOR** y **EMPLEADO**. El Empleado no accede a RMS, costos
  ni reportes.
- Endpoints REST para auth, tiendas, unidades, productos, stock, ventas,
  proveedores, compras, pedidos, caja, reportes y usuarios.
- No se usan triggers ni procedimientos almacenados; las reglas viven en los
  servicios.

### Frontend y experiencia de usuario

- Rediseño completo de **15 pantallas**: login, launcher, POS.NET y 12 pantallas
  de RMS.NET.
- Sistema visual con tokens de color, tipografía, espaciados, cards, tablas,
  badges, botones, formularios, alertas e iconos SVG propios.
- Diseño responsive para escritorio, tablet y móvil.
- **POS.NET:** grilla de productos con precio y stock, búsqueda/escaneo, panel de
  pedido, totales, medios de pago (Efectivo, Yape, Plin, Tarjeta), estado de caja,
  cálculo de vuelto solo para efectivo y ticket interno imprimible. Está pensado
  para teclado y lector de código de barras.
- **RMS.NET:** sidebar oscuro, topbar con búsqueda global, dashboard con KPIs
  (ventas del día, productos por vencer, stock crítico, pedidos enviados),
  gráfico de entradas/salidas de los últimos 7 días, inventario actualizado y
  accesos rápidos.
- Pantallas RMS: dashboard, productos, unidades, tiendas, stock/kardex, ventas,
  reportes, usuarios, compras, pedidos, proveedores y caja.
- Estados de inventario visibles: `Óptimo`, `Por vencer`, `Vencido` y
  `Stock bajo`.
- La tienda por defecto es la primera tienda asignada; el seed prioriza
  `Tienda Principal`, que tiene stock inicial.

### Calidad y pruebas

- **60 pruebas automatizadas en verde:** 53 de integración y 7 unitarias.
- Se verifican los criterios de aceptación **CA1 a CA6**.
- Se prueba el esquema: 18 tablas, 7 vistas, ausencia de tablas `stock`/`kardex`
  y ausencia de columnas derivadas.
- Se probaron flujos de autenticación, permisos, catálogo, stock, ventas con
  efectivo y Yape, anulación con reposición de stock, compras, pedidos, caja,
  proveedores, tiendas, unidades y usuarios.
- Se verificó el flujo E2E: caja abierta, venta Yape vinculada a caja, resumen con
  ventas en efectivo en 0 y cierre sin diferencia.
- `npm run lint` y `npm run format:check` pasan sin errores.
- Las pruebas se ejecutaron sobre MariaDB 12.3.2.
- **No se midió formalmente el tiempo de respuesta de 2 segundos (RNF01).** Si se
  menciona, debe quedar como pendiente de medición, no como resultado logrado.

### Documentación y gestión

- `README.md` actualizado con instalación, scripts, alcance y estado.
- `docs/01` a `docs/05` actualizados; `docs/03` describe la arquitectura real y
  `docs/04` la API final.
- ADR-001 a ADR-004 documentan decisiones de POS/RMS, modelo normalizado,
  kardex/stock por vistas y cobro en efectivo.
- `tasks.md` actualizado con las tareas de ingeniería y la tabla académica.
- Los archivos `.docx` académicos no se modificaron.

## Cambios que debes aplicar por sección

### Resumen

- Reemplaza la descripción de “proyecto por desarrollar” por una síntesis del
  proyecto **implementado**.
- Menciona que se completaron MVP 1 y MVP 2, que la base tiene 18 tablas y 7
  vistas, que se rediseñaron POS.NET y RMS.NET y que se validó con 60 pruebas.
- Mantén la extensión aproximada de un resumen y actualiza las palabras clave si
  corresponde.
- No inventes métricas de negocio (ventas reales, ahorro económico, reducción de
  tiempo) que no se hayan medido.

### Introducción

- Cambia el tiempo verbal: donde decía “se plantea desarrollar”, “tendrá” o
  “por ahora”, redacta en pasado para lo implementado.
- Explica que el objetivo del informe se mantiene: comprender el problema y
  justificar la solución, pero ahora con evidencia de implementación.
- Mantén la descripción de los cinco apartados y el alcance no fiscal.

### 1. Problema y causas raíz

- Conserva el contexto, el diagrama de Ishikawa y los perfiles de usuario.
- Actualiza solo lo necesario para que no contradiga el sistema real.
- En 1.4, puedes añadir una reflexión breve sobre cómo la implementación confirmó
  o ajustó la lectura del problema.
- No agregues causas nuevas sin evidencia.

### 2. Requisitos funcionales y no funcionales

- Actualiza la Figura 6 o la tabla de requisitos para mostrar el estado final:
  RF01–RF06 implementados, con indicación de MVP 1 o MVP 2.
- Incorpora explícitamente el alcance MVP 2: proveedores, compras, pedidos,
  caja, Yape/Plin/tarjeta y anulación total de ventas.
- Aclara que la devolución implementada es la anulación completa de la venta, no
  una devolución parcial.
- Actualiza la Tabla 1 de trazabilidad causa raíz → requisitos con las evidencias
  reales.
- En 2.2, reemplaza la frase de que “faltan historias de proveedores, historial
  de compras y ajuste de stock” por el estado real: esas historias se
  completaron y se probaron. Mantén como pendiente solo lo que realmente no se
  hizo.
- Si insertas una tabla de trazabilidad RF/HU/MVP/estado/evidencia, usa los datos
  reales y renumera las tablas posteriores.

Datos de historias de usuario que puedes usar:

- HU-01 a HU-12: MVP 1, implementadas.
- HU-13: compras y proveedores, MVP 2, implementada.
- HU-14: pedidos y caja, MVP 2, implementada.
- Total: 14 historias, 69 puntos, según `spec.md`.

### 3. Arquitectura técnica y justificación de tecnologías

- **3.1 Lean Inception:** actualiza el canvas y el texto para indicar que MVP 1 y
  MVP 2 se completaron. Ajusta la descripción de F3: no es solo “ingreso de
  compras”, también incluye proveedores, pedidos y caja. Las alertas de stock
  bajo sí se implementaron mediante `v_stock_bajo` y el reporte correspondiente;
  corrige cualquier frase que las deje como pendientes.
- **3.2 Arquitectura de tres capas:** describe la implementación real con las
  carpetas `public`, `src/routes`, `src/controllers`, `src/services` y
  `src/repositories`. Explica que las reglas están en servicios, que la base no
  tiene triggers ni procedimientos, que las ventas usan transacción y bloqueo de
  lotes, y que el stock se obtiene de vistas.
- **3.3 Tecnologías:** actualiza las Tablas 2 y 3 con el stack real:
  - Frontend: HTML, CSS, JavaScript vanilla, iconos SVG, diseño responsive.
  - Backend: Node.js 22, Express 4, MySQL/MariaDB, `mysql2`, Zod.
  - Seguridad: JWT en cookie httpOnly, bcryptjs, helmet, rate limit.
  - Pruebas y calidad: Vitest, Supertest, ESLint, Prettier.
  - Herramientas: VS Code, npm, Git si corresponde.
  - Justifica cada tecnología con documentación oficial y sin inventar fuentes.
- **3.4 Retroalimentación personal:** actualiza la reflexión con lo aprendido al
  implementar: separación de capas, transacciones, vistas, seguridad y pruebas.
  Menciona como pendiente la medición formal de rendimiento (RNF01), si no se
  realizó.

### 4. Reflexión personal: metas y rol en el equipo

- **4.1 Rol en el equipo:** conserva la Tabla 4 y la conformación del equipo.
  Amplía tu aporte real como Arquitecto de Software: modelo de datos, backend,
  reglas de negocio, frontend, pruebas y documentación, sin atribuirte el trabajo
  de otros.
- **4.2 Metas personales:** actualiza la Tabla 5 con el estado de cada meta.
  Marca como logrado solo lo verificable:
  - Historias con criterios de aceptación: logrado.
  - Product Backlog priorizado y estimado: logrado según `tasks.md`.
  - Interfaces responsive: logrado (15 pantallas).
  - Tres capas implementadas: logrado.
  - Autenticación y roles: logrado.
  - Trabajo auto-organizado: indícalo como parcial o pendiente si no tienes
    evidencia de Daily Scrum, revisiones y retrospectivas. **No inventes
    asistencia a reuniones.**
- Añade una reflexión final sobre lo que aprendiste y lo que queda por mejorar.

### 5. Redacción, fuentes y citas

- Mantén los criterios de redacción y citación APA 7.
- Actualiza la Tabla 6 y la lista de referencias con las fuentes oficiales de las
  tecnologías realmente usadas: Node.js, Express, MySQL/MariaDB, Zod, JWT,
  bcryptjs, Vitest, Supertest, ESLint, Prettier y MDN Web Docs.
- No agregues referencias que no se citen en el texto.
- Verifica que las citas dentro del texto coincidan con la lista final.

## Tablas y figuras

Actualiza o inserta, según corresponda:

1. **Figura 6 / requisitos:** estado final de RF01–RF06, MVP y estado
   “Implementado”. Si no puedes editar la imagen, actualiza el texto, la caption
   y agrega una nota indicando que el estado final está en la tabla de
   trazabilidad.
2. **Figura 7 / Lean Inception:** marca MVP 1 y MVP 2 como completados y ajusta
   las métricas de validación con los resultados reales.
3. **Figura 8 / arquitectura:** actualiza la descripción para que coincida con
   las capas y carpetas reales. Si no puedes editar el diagrama, añade una nota
   y una descripción textual.
4. **Tabla 1:** causas raíz y requisitos, con evidencia de implementación.
5. **Tablas 2 y 3:** tecnologías reales del frontend y backend.
6. **Tabla 4:** conformación del equipo, sin cambios salvo que exista información
   desactualizada.
7. **Tabla 5:** metas personales, con estado y evidencia.
8. **Tabla 6:** fuentes consultadas, ampliada con las tecnologías usadas.
9. **Tabla adicional de trazabilidad RF/HU/MVP/estado/evidencia:** insértala en
   la sección 2, antes o después de la Tabla 1, y renumera.
10. **Tabla adicional de pruebas:** insértala en 3.4 o 4.2 con la matriz
    CA1–CA6, 53 pruebas de integración y 7 unitarias. Renumera.

## Reglas de redacción

- Usa español académico claro, en pasado para lo implementado y en futuro solo
  para lo que realmente queda pendiente.
- No inventes resultados, métricas, reuniones, roles ni funcionalidades.
- No afirmes que se midió el RNF01 de 2 segundos si no existe una prueba de
  rendimiento.
- No afirmes devoluciones parciales ni documentos fiscales.
- No menciones React, Lovable ni frameworks frontend como parte del stack; el
  frontend es vanilla. Si mencionas las plantillas visuales, aclara que fueron
  solo referencia de diseño.
- No cambies la carátula ni el título académico sin autorización.
- Mantén la coherencia entre Resumen, Introducción, Requisitos, Arquitectura,
  Reflexión y Fuentes.
- Conserva el formato de tablas, figuras, captions, numeración y citas.
- Revisa que no queden frases como “por ahora”, “se plantea”, “faltan historias”,
  “queda pendiente definir autenticación” o “MVP 2 solo F3” cuando ya no sean
  ciertas.

## Entregable esperado

Entrega:

1. El informe actualizado en una copia del `.docx`, conservando la plantilla.
2. Un registro de cambios con columnas: sección, cambio realizado, motivo.
3. Una lista de tablas y figuras actualizadas o insertadas.
4. Una lista de pendientes reales, si existen (por ejemplo, medición formal de
   rendimiento o evidencias de ceremonias Scrum).
5. Una verificación final de coherencia: 18 tablas, 7 vistas, 60 pruebas,
   MVP 1 y MVP 2 implementados, sin documentos fiscales y sin devoluciones
   parciales.
