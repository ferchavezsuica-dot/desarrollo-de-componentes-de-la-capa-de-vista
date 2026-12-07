![](media/image1.png){width="1.0416666666666667in"
height="1.03125in"}

**ESCUELA DE EDUCACIÓN SUPERIOR TECNOLÓGICA**

**PRIVADA "IDAT"**

**PROGRAMA DE ESTUDIOS EN DESARROLLO DE SISTEMAS**

**FRONT-END Y BACK-END**

**APLICACIÓN WEB DE GESTIÓN DE INVENTARIO PARA BODEGAS Y BAZARES DE BAJO
CAPITAL**

**INFORME ESCRITO DE INVESTIGACIÓN**

Entrega individual por EVA

**Estudiante:**

Chavez Suica Daniel Fernando

**Docente:**

Palacios Guzman Susan

**Lima -- Perú**

**Año: 2026**

```{=openxml}
<w:p><w:r><w:br w:type="page"/></w:r></w:p>
```

# **Resumen**

El presente informe individual analiza el problema que da origen al proyecto de desarrollo de una aplicación web de gestión de inventario para bodegas y bazares de bajo capital. Estos negocios, atendidos por el dueño y uno o dos empleados, llevan el control de sus productos en cuadernos o papeles, por lo que no conocen su stock real ni pueden decidir con datos cuándo y cuánto comprar.

A partir del contexto del caso, representado por la bodega de Rosa, se describen los procesos actuales del negocio, las causas del problema mediante un diagrama de Ishikawa con seis categorías y los perfiles de Rosa (Administrador) y Marco (Empleado), que usarán el sistema, y de Carmen, una clienta que aporta el punto de vista del cliente. Luego se presentan los requisitos funcionales y no funcionales, centrados en el control de stock mediante la entrada de compras de proveedores y la salida de ventas de productos, sin gestionar documentos como guías de remisión, facturas o boletas; la solución propuesta con la técnica Lean Inception y sus métricas de validación; y la arquitectura de tres capas (vista, negocio y datos).

El proyecto se implementó como SURTIA, una suite compuesta por POS.NET (caja) y RMS.NET (back office), que comparten backend y base de datos. Se completaron el MVP 1 y el MVP 2: autenticación y roles, catálogo con imágenes, stock inicial por tienda, unidades, tiendas, stock y kardex, POS con efectivo y pagos electrónicos, reportes, usuarios, proveedores, compras con lotes, pedidos a proveedores, caja y anulación total de ventas con reposición de stock. La base de datos quedó normalizada en 18 tablas y 7 vistas, sin tablas de stock ni de kardex, y el frontend vanilla se rediseñó con un sistema visual responsive para 15 pantallas. La calidad se verificó con 60 pruebas automatizadas —53 de integración y 7 unitarias—, lint y formato. El informe cierra con una reflexión personal sobre las metas y el rol en el equipo, y con las fuentes consultadas en formato APA.

**Palabras clave:** inventario, stock, bodegas y bazares, diagrama de Ishikawa, Lean Inception, arquitectura de tres capas, Scrum, POS, RMS.

# **Introducción**

Las bodegas y los bazares son negocios de venta al detalle con poco capital de trabajo, donde cada compra mal decidida o cada venta no registrada afecta directamente la economía del dueño. En la práctica, la información del inventario vive en un cuaderno, en boletas sueltas o en la memoria de quienes atienden, lo que genera ventas perdidas, mercadería inmovilizada y pérdidas que no se detectan a tiempo.

Frente a esta situación, el proyecto desarrolló una aplicación web simple y económica, adaptada a celular y computadora, que permite conocer el stock real, registrar la entrada de compras de proveedores, la salida de ventas de productos y los ajustes de stock, y administrar productos, proveedores, pedidos, caja y usuarios. La aplicación se centra en el control de stock y no gestiona documentos como la guía de remisión, las facturas de compra o de venta ni las boletas de venta. La solución se implementó con HTML, CSS y JavaScript vanilla en la vista, Node.js y Express en el backend, y MySQL/MariaDB en la capa de datos.

Este informe se organiza en cinco apartados: (1) el problema y sus causas raíz, (2) los requisitos funcionales y no funcionales, (3) la arquitectura técnica y la justificación de las tecnologías, (4) la reflexión personal sobre las metas y el rol en el equipo, y (5) la redacción, las fuentes y las citas. El objetivo es comprender a fondo el problema, justificar la solución y contrastar el diseño con la implementación final.

# **1. Problema y causas raíz**

## **1.1 Contexto del caso**

El caso corresponde a bodegas y bazares de bajo capital: negocios
familiares de venta al detalle, atendidos por el dueño y uno o dos
empleados. Manejan cientos de artículos de rotación variable y no
cuentan con margen económico para errores de compra ni para sistemas
costosos.

En la práctica, el inventario se lleva en un cuaderno o en papel y las
compras se deciden por intuición, sin datos de rotación ni de stock
real. El sistema contempla dos tipos de usuario: el Administrador, que
es el dueño del negocio, y el Empleado, que se encarga de la atención y
del almacén.

Para ilustrar el caso se emplea la bodega de Rosa, un negocio ficticio
construido para el proyecto. Rosa tiene 45 años, es la dueña de la
bodega y la usuaria con rol de Administrador. Lleva 10 años al frente
del negocio, está en él todo el día y usa tanto la PC como el celular.
Rosa compra a sus proveedores según lo que recuerda o lo que ve
faltante, revisa el cuaderno al cierre del día y realiza conteos
esporádicos que le toman horas. Sus conteos del cuaderno no cuadran con
lo que realmente hay, a veces compra de más y el producto no rota, y se
entera tarde de que algo se agotó. Ella lo resume así: "Siento que vendo
bastante, pero nunca sé cuánto gano ni qué me falta hasta que ya se
acabó". El sistema le permitiría administrar su tienda y, si el negocio
crece, otras tiendas desde un mismo lugar.

El segundo personaje es Marco, empleado de la bodega de Rosa con rol de
Empleado. Se encarga de la atención al público y del almacén: atiende a
los clientes y recibe y mueve la mercadería durante el día. Como el
inventario depende del cuaderno y de la memoria, Marco no puede
confirmar con certeza si un producto está disponible, y cuando hay mucha
atención las ventas se anotan tarde o se olvidan. Esta situación muestra
que el problema afecta a ambos roles: Rosa no tiene información
confiable para decidir, y Marco no tiene una herramienta simple que le
permita registrar al momento.

Para entender dónde falla el control en la bodega de Rosa, la Figura 1
resume el perfil del negocio y sus usuarios, y muestra, de izquierda a
derecha, los cuatro procesos de una tienda tipo bazar tal como Rosa los
lleva hoy, sin apoyo tecnológico: la administración de tiendas, el
abastecimiento (control de stock), la atención al cliente, con
posibilidad de delivery, y la gestión comercial, cuyas compras vuelven a
alimentar el abastecimiento. En la parte inferior se resume cómo está el
negocio actualmente. Como se observa, la información se pierde entre un
proceso y el siguiente: las ventas y los ingresos no se registran al
momento, el stock no refleja lo que hay y la gestión comercial se hace
sin datos, lo que se relaciona con las causas que se analizan en la
sección 1.2.

**Síntesis del problema.** El negocio vende y compra a diario, pero no
cuenta con un control digital y confiable de su inventario. Por eso no
conoce su stock real ni puede decidir con información cuándo y cuánto
comprar.

![](media/image9.png){width="9.3in"
height="5.765999562554681in"}

**Figura 1. Bodega de Rosa: perfil del negocio, procesos actuales y
situación actual**

_Fuente: elaboración propia._

## **1.2 Diagrama de Ishikawa**

Para identificar el origen del problema se elaboró un diagrama de
Ishikawa con seis categorías. Cada causa se clasifica como raíz (R),
contribuyente (C) o deducida del contexto (★ D), como se muestra en la
Figura 2.

![](media/image3.png){width="7.916666666666667in"
height="4.979166666666667in"}

**Figura 2. Diagrama de Ishikawa del problema de control de inventario**

_Fuente: elaboración propia._

## **Lectura del diagrama**

El diagrama muestra que el desafío central es la ausencia de un control
confiable y actualizado del stock real del negocio. Las causas raíz se
distribuyen en las seis categorías analizadas:

- **Datos:** el inventario existe solo en un cuaderno, sin una fuente
  única de verdad.

<!-- -->

- **Procesos:** las ventas y los ingresos de mercadería no se registran
  al momento.

- **Tecnología:** no existe una herramienta digital de inventario.

- **Gobierno de datos:** los productos no tienen códigos ni unidades
  estandarizadas.

- **Personas:** el dueño y los empleados dependen de la memoria para
  saber qué hay y qué falta.

- **Negocio:** las compras se deciden sin datos de rotación.

Estas causas se traducen en ventas perdidas, capital inmovilizado,
pérdidas no detectadas (mermas, vencimientos o robos sin trazabilidad),
alto esfuerzo manual y decisiones tomadas sin información. Por ello, el
problema no es solo tecnológico: es de datos, procesos y hábitos de
trabajo, y requiere una solución simple que el equipo pueda adoptar sin
esfuerzo. Las causas marcadas como deducidas (★ D) no están explícitas
en la información disponible, por lo que conviene validarlas con dueños
de bodegas reales.

## **1.3 Perfiles de usuario**

Para ponerle rostro al problema se construyeron tres perfiles: Rosa, con
rol de Administrador (Figura 3), y Marco, con rol de Empleado (Figura
4), que corresponden a los dos roles del sistema, y Carmen, una clienta
habitual de la bodega (Figura 5), que aporta el punto de vista del
cliente.

![](media/image4.png){width="6.25in"
height="3.1875in"}

**Figura 3. Perfil de usuario (persona) del Administrador**

_Fuente: elaboración propia._

![](media/image8.png){width="5.9in"
height="3.142057086614173in"}

**Figura 4. Perfil de usuario (persona) del Empleado**

_Fuente: elaboración propia._

![](media/image10.png){width="5.9in"
height="3.065234033245844in"}

**Figura 5. Perfil (persona) del Cliente**

_Fuente: elaboración propia._

Rosa busca saber cuánto stock real tiene y cuánto dinero hay en
mercadería, comprar solo lo que se vende y controlar lo que registran
los empleados. Sus necesidades (ver reportes de stock, ventas y compras;
administrar productos, precios y proveedores; y dar permisos distintos a
cada empleado) coinciden con las funcionalidades planteadas para la
aplicación (F1, F2 y F3).

Marco, en cambio, necesita una herramienta rápida y simple para su
trabajo diario: consultar el stock antes de ofrecer un producto,
registrar cada venta en el momento y registrar la entrada de las compras
de proveedor que recibe. Su perfil justifica los requisitos de registro
inmediato (RF04 y RF05), interfaz simple (RNF05) y restricción por rol
(RNF06), pues el Empleado no debe ver costos ni reportes. Con ambos
perfiles, el sistema responde a quien decide (Rosa) y a quien opera
(Marco).

Carmen no usa la aplicación: su perfil aporta el punto de vista del
cliente sobre los dolores al comprar, como pedir un producto que la
bodega no sabe con certeza si tiene. Esa frustración termina en ventas
perdidas y ayuda a justificar la consulta de stock actualizado (RF03) y
el registro de la salida de ventas al momento (RF05).

## **1.4 Retroalimentación personal**

Al desarrollar este apartado comprendí que el problema de las bodegas y
bazares no se resuelve solo con tecnología: las causas raíz están
repartidas entre los datos, los procesos y los hábitos de trabajo, por
lo que la solución debe ser simple y fácil de adoptar. El diagrama de
flujo de la Figura 1 sigue el modelado de negocio, que consiste en
conocer cómo funciona el negocio identificando sus procesos (_Caso
aplicado de RUP_, s. f.), y el Customer Journey, que permite ubicar los
momentos de dolor (IZO, s. f.). Los perfiles de Rosa, Marco y Carmen
(Figuras 3, 4 y 5) siguen las fases de empatizar y definir del Design
Thinking, que piden comprender cómo piensan y sienten las personas
(Uribe Berríos, 2021). Como aspecto por mejorar, las causas deducidas y
los perfiles ficticios deben validarse con dueños de bodegas reales; en
adelante, quiero respaldar el análisis con fuentes y datos del sector.

# **2. Requisitos funcionales y no funcionales**

Los requisitos funcionales se redactaron como historias de usuario, una forma simple de documentar lo que desea el usuario final mediante un rol, un objetivo y un beneficio, acompañada de un criterio de aceptación. Los requisitos no funcionales definen las cualidades que debe cumplir el sistema. La Figura 6 presenta los seis requisitos funcionales (RF01 a RF06) y los seis no funcionales (RNF01 a RNF06). El estado final de implementación se detalla en la Tabla 1.

![](media/image5.png){width="7.760416666666667in"
height="4.729166666666667in"}

**Figura 6. Requisitos funcionales (historias de usuario) y no
funcionales del proyecto**

_Fuente: elaboración propia._

Los seis requisitos funcionales se implementaron. RF01 (tiendas y usuarios), RF02 (catálogo de productos con imagen opcional), RF03 (stock actual, kardex y stock inicial por tienda), RF05 (salida de ventas) y RF06 (reportes) forman parte del MVP 1; RF04 (entrada de compras) se completó en el MVP 2 junto con proveedores, pedidos a proveedores y caja. Además, el POS admite efectivo, Yape, Plin y tarjeta, y el sistema permite anular una venta completa con reposición automática del stock. La aplicación no gestiona guías de remisión, facturas ni boletas, y no implementa devoluciones parciales.

El alcance quedó organizado en 14 historias de usuario y 69 puntos: HU-01 a HU-12 en el MVP 1 y HU-13 y HU-14 en el MVP 2. Todas las historias planificadas se implementaron y se cubrieron con pruebas de integración. Las historias de proveedores, historial de compras y ajuste de stock que en la versión anterior del informe figuraban como pendientes ya forman parte del sistema.

## **2.1 Relación entre las causas raíz y los requisitos**

Para comprobar que los requisitos responden al problema, la Tabla 1 relaciona la causa raíz de cada categoría del diagrama de Ishikawa con los requisitos que la atienden y con el estado final de implementación.

**Tabla 1.** Causas raíz, requisitos que las atienden y estado de implementación

| **Categoría**     | **Causa raíz**                                                                   | **Requisitos que la atienden**                                                                       | **Estado**   |
| ----------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------ |
| Datos             | Inventario solo en cuaderno, sin una fuente única de verdad.                     | RF02 (catálogo estandarizado) y RF03 (consulta del stock actualizado).                               | Implementado |
| Procesos          | Las ventas y los ingresos de mercadería no se registran al momento.              | RF04 (la compra de proveedor suma al stock) y RF05 (la venta descuenta el stock al momento).         | Implementado |
| Tecnología        | No existe una herramienta digital de inventario.                                 | Aplicación web con RNF04 (celular y PC) y RNF05 (usabilidad).                                        | Implementado |
| Gobierno de datos | Productos sin códigos ni unidades estandarizadas; no se controla quién registra. | RF02 (nombre, código, unidad, costo y precio), RNF02 (acceso autenticado) y RNF06 (control por rol). | Implementado |
| Personas          | Dependencia de la memoria para saber qué hay y qué falta.                        | RF03 (stock disponible a la vista) y RNF05 (interfaz simple).                                        | Implementado |
| Negocio           | Compras decididas sin datos de rotación.                                         | RF06 (ventas por día o periodo) y RF04 (ingreso de compras, MVP 2).                                  | Implementado |

Todas las causas raíz tienen al menos un requisito asociado y una funcionalidad implementada. La base de datos normalizada, las vistas de stock y kardex, la autenticación con roles y las pruebas automatizadas permiten comprobar que los requisitos no quedaron solo en el diseño.

## **2.2 Retroalimentación personal**

Al revisar los requisitos comprobé que las historias de usuario obligan a pensar en quién necesita cada función y para qué. La implementación permitió cerrar las brechas que el informe anterior dejaba abiertas: se completaron las historias de proveedores, compras, pedidos, caja y ajuste de stock, y se resolvieron la autenticación y el control de acceso por roles. Registrar al momento la entrada de compras (RF04) y la salida de ventas (RF05) ataca directamente el problema de los procesos, mientras que las vistas de stock y kardex convierten el inventario en una fuente única de consulta.

También aprendí que un requisito debe poder verificarse. Por eso cada historia se asoció con una prueba: las 53 pruebas de integración cubren autenticación, permisos, catálogo con imágenes, stock inicial por tienda, stock, ventas, compras, pedidos, caja, proveedores, tiendas, unidades y usuarios; las 7 pruebas unitarias cubren el cálculo de vuelto y el comprobante. Como aspectos pendientes quedan las devoluciones parciales, los documentos fiscales y la medición formal del tiempo de respuesta de 2 segundos (RNF01), que no se incluyó en esta entrega.

# **3. Arquitectura técnica y justificación de tecnologías**

Este apartado presenta la solución propuesta con la técnica Lean Inception, la arquitectura de tres capas que organiza el sistema y las tecnologías elegidas para el frontend y el backend, junto con la razón de cada elección.

## **3.1 Solución propuesta: Lean Inception**

Lean Inception es una técnica de trabajo en equipo que permite definir, en un solo tablero, la visión del producto, los segmentos de personas, las funcionalidades, el producto mínimo viable (MVP), el plano de entregas y las métricas de validación (IDAT, s. f.). El tablero del proyecto se muestra en la Figura 7.

La visión es una aplicación web simple, económica y adaptada a celular y computadora. Las funcionalidades se agruparon en tres bloques: F1 (productos, stock, tiendas, usuarios y roles), F2 (salida de ventas) y F3 (ingreso de compras y abastecimiento). El MVP 1 cubrió F1 y F2; el MVP 2 completó F3 con proveedores, compras, pedidos a proveedores y caja. Las alertas de stock bajo también se implementaron mediante la vista `v_stock_bajo` y el reporte correspondiente. La aplicación no incluye guías de remisión, facturas ni boletas.

El proyecto se organizó con Scrum, marco creado por Ken Schwaber y Jeff Sutherland (2020), con Sprints de un mes o menos. Para validar la calidad funcional se ejecutaron 60 pruebas automatizadas: 53 de integración y 7 unitarias. Las métricas de tiempo y costo del negocio —tiempo de cierre del día y diferencia entre stock del sistema y conteo físico— quedan como pendientes de medición en campo; no se presentan como resultados obtenidos.

![](media/image6.png){width="8.1in"
height="5.950799431321085in"}

**Figura 7. Canvas de Lean Inception del proyecto de gestión de inventario**

_Fuente: elaboración propia, con el formato de la Guía ABP 01 (IDAT, s. f.)._

## **3.2 Arquitectura de tres capas**

La arquitectura en capas se basa en la separación: cada capa agrupa los componentes que comparten una funcionalidad común y se mantiene lo más independiente posible del resto. En una aplicación de tres capas, la solicitud del usuario pasa primero por la presentación, luego por las reglas de negocio y por último por el almacenamiento, y la respuesta regresa por el mismo camino (Acosta Gonzaga et al., 2006). La Figura 8 muestra cómo se aplicó en el proyecto.

![](media/image7.png){width="5.416666666666667in"
height="4.229166666666667in"}

**Figura 8. Arquitectura de tres capas del sistema de gestión de inventario**

_Fuente: elaboración propia, a partir de Acosta Gonzaga et al. (2006)._

La implementación final se organizó así:

- **Capa de Vista (`public/`):** HTML, CSS y JavaScript vanilla, con un sistema de diseño responsive, iconos SVG y 15 pantallas: login, launcher, POS.NET y 12 pantallas de RMS.NET.
- **Borde HTTP (`src/routes` y `src/controllers`):** declara los endpoints, aplica autenticación, autorización por rol y validación con Zod.
- **Capa de Negocio (`src/services`):** contiene las reglas de venta, compra, pedido, caja, stock, usuarios y reportes; abre transacciones y bloquea lotes cuando corresponde.
- **Capa de Datos (`src/repositories` y MySQL/MariaDB):** ejecuta SQL parametrizado; el stock y el kardex se calculan con vistas, no con tablas `stock` o `kardex`.
- **Base de datos:** 18 tablas base y 7 vistas; sin triggers ni procedimientos almacenados. No se guardan las columnas derivadas `total`, `subtotal`, `vuelto` ni `saldo`.

La venta se ejecuta en una transacción y bloquea los lotes con `SELECT ... FOR UPDATE`, aplicando FEFO (primero vence, primero sale). La compra reutiliza el lote si existe o lo crea, y el stock sube por `v_kardex`. La anulación de una venta cambia su estado a `ANULADA` y el stock se repone porque la vista excluye las ventas anuladas.

## **3.3 Tecnologías del proyecto**

Las tecnologías se eligieron según las restricciones del proyecto: una aplicación web para celular y PC, herramientas gratuitas o de bajo costo y un equipo pequeño que debe dominarlas pronto. Las Tablas 2 y 3 resumen el stack final.

**Tabla 2.** Tecnologías del frontend (capa de Vista)

| **Tecnología**       | **Uso en el proyecto**                                    | **Justificación**                                                                                      |
| -------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| HTML                 | Estructura de las 15 pantallas y formularios.             | MDN Web Docs (s. f.-a) lo define como el bloque básico de la web.                                      |
| CSS                  | Diseño visual, tokens, componentes y responsive.          | Las media queries permiten adaptar la interfaz a celular y PC (MDN Web Docs, s. f.-c).                 |
| JavaScript vanilla   | Interactividad, carrito, pagos, filtros y consumo de API. | MDN Web Docs (s. f.-b) lo describe como el lenguaje de scripting de la web; se mantuvo sin frameworks. |
| SVG e iconos propios | Sistema visual y estados de la interfaz.                  | Evita dependencias externas y mantiene el frontend liviano.                                            |

**Tabla 3.** Tecnologías del backend (capas de Negocio y Datos) y herramientas

| **Tecnología**              | **Uso en el proyecto**                | **Justificación**                                                                    |
| --------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------ |
| Node.js 22                  | Servidor de la aplicación.            | Entorno de ejecución de JavaScript asíncrono y orientado a eventos (Node.js, s. f.). |
| Express 4                   | Rutas, middlewares y API REST.        | Framework minimalista para Node.js que facilita organizar el borde HTTP.             |
| MySQL/MariaDB + mysql2      | Base de datos y acceso parametrizado. | Base relacional de código abierto; mysql2 ofrece consultas y transacciones.          |
| Zod                         | Validación de entrada.                | Declara esquemas y valida los datos antes de llegar al servicio.                     |
| JWT en cookie httpOnly      | Autenticación.                        | La cookie httpOnly reduce el acceso del JavaScript del cliente al token.             |
| bcryptjs                    | Hash de contraseñas.                  | Almacena contraseñas con hash y salt.                                                |
| multer                      | Subida de imágenes de productos.      | Valida tipo y tamaño y guarda la imagen en el servidor.                              |
| helmet y express-rate-limit | Seguridad.                            | Cabeceras HTTP y límite de intentos de login.                                        |
| Vitest + Supertest          | Pruebas unitarias e integración.      | Permiten probar la API sin levantar un navegador.                                    |
| ESLint + Prettier           | Calidad y formato.                    | Detectan errores y mantienen un estilo consistente.                                  |
| Visual Studio Code          | Desarrollo y organización del código. | Editor multiplataforma con soporte para Node.js y JavaScript (Microsoft, s. f.).     |

Todas las tecnologías elegidas son gratuitas y se integraron en el repositorio. La autenticación se resolvió con JWT en cookie httpOnly, contraseñas con bcryptjs, helmet y rate limit; el Empleado no recibe costos ni accede a reportes.

## **3.4 Retroalimentación personal**

Con este apartado entendí que elegir una arquitectura es decidir dónde vive cada regla: descontar el stock al vender, por ejemplo, corresponde a la capa de Negocio y no a la interfaz ni a la base de datos. La separación en `routes`, `controllers`, `services` y `repositories` permitió implementar las reglas sin triggers ni procedimientos, y las vistas `v_stock_actual` y `v_kardex` evitaron duplicar información. La Lean Inception me permitió pasar de la visión del producto a un plan de entrega y cerrar MVP 1 y MVP 2. Scrum aportó la forma de construirlo con incrementos verificables (Schwaber & Sutherland, 2020).

La implementación también mostró la importancia de las pruebas: las 53 pruebas de integración y las 7 unitarias permitieron comprobar el descuento de stock, el vuelto, los permisos, las compras, los pedidos, la caja y la anulación. Como aspecto por mejorar queda la medición formal del rendimiento (RNF01) y la validación de las métricas de tiempo y costo con los usuarios del negocio.

# **4. Reflexión personal: metas y rol en el equipo**

## **4.1 Rol en el equipo**

El equipo está formado por cinco integrantes con roles complementarios, como muestra la Tabla 4. Es un equipo pequeño y multidisciplinario que se organiza por sí mismo, características propias de los equipos ágiles (PMI & Agile Alliance, 2017; Schwaber & Sutherland, 2020).

**Tabla 4.** Conformación del equipo de trabajo y roles

| **Integrante**          | **Rol en el proyecto** | **Responsabilidades**                                                                                           |
| ----------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------- |
| Daniel Chavez           | Arquitecto de software | Diseñar la arquitectura, definir capas y tecnologías, y verificar que el desarrollo siga el diseño establecido. |
| Daniela Del Aguila Cruz | Tester                 | Diseñar planes de prueba, ejecutar pruebas y asegurar la calidad del producto.                                  |
| Jose Flores             | Jefe de proyecto       | Planificar tiempos, coordinar al equipo y mitigar riesgos.                                                      |
| Renzo Cruz Aranda       | Desarrollador          | Desarrollar módulos, corregir errores e integrar componentes.                                                   |
| Jorge Paolo Perez Cuno  | Analista de negocios   | Levantar requerimientos, analizar procesos y traducirlos en especificaciones.                                   |

En este proyecto me desempeñé como Arquitecto de Software. Mi aporte principal fue el diseño del modelo de datos normalizado, la definición de la arquitectura de tres capas, la implementación del backend con Express y MySQL/MariaDB, la integración de las reglas de negocio, el rediseño del frontend vanilla, las pruebas automatizadas y la documentación. También apoyé la revisión de requisitos y la validación de los criterios de aceptación. Entiendo que en un equipo auto-organizado la responsabilidad es compartida y que el trabajo de cada integrante contribuye al incremento.

## **4.2 Metas personales**

A partir de las áreas que el equipo identificó para fortalecer, la Tabla 5 presenta las metas, las acciones realizadas y la evidencia o estado final.

**Tabla 5.** Metas personales, acciones y estado de logro

| **Meta**                                                     | **Acciones realizadas**                                                              | **Estado y evidencia**                                                                                                     |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| 1. Redactar historias de usuario con criterios de aceptación | Se documentaron 14 historias (HU-01 a HU-14) con rol, acción, beneficio y criterios. | Logrado: `spec.md` y `tasks.md`.                                                                                           |
| 2. Priorizar y estimar el Product Backlog                    | Se organizaron 69 puntos y se separaron MVP 1 y MVP 2.                               | Logrado: `tasks.md` y plan de tareas.                                                                                      |
| 3. Diseñar interfaces responsive                             | Se implementó un sistema visual y 15 pantallas adaptables.                           | Logrado: login, launcher, POS y 12 pantallas RMS.                                                                          |
| 4. Implementar las tres capas en el código                   | Se separaron rutas, controladores, servicios y repositorios.                         | Logrado: estructura `src/` y pruebas de integración.                                                                       |
| 5. Dominar autenticación y control de acceso por roles       | Se implementó JWT en cookie httpOnly, bcrypt, roles y permisos.                      | Logrado: pruebas de auth y permisos.                                                                                       |
| 6. Practicar el trabajo auto-organizado                      | Se trabajó con entregas incrementales y revisión de tareas.                          | Parcial: no se adjunta evidencia de todas las ceremonias Scrum; queda pendiente registrar Daily, revisión y retrospectiva. |

Las metas 1 a 5 se cumplieron y se verificaron con el código y las pruebas. La meta 6 requiere completar el registro de las ceremonias y la retrospectiva final. Como aprendizaje personal, la implementación confirmó que la arquitectura y las pruebas no son pasos separados: las decisiones de diseño se validan cuando el sistema se ejecuta y se prueba con datos reales. Queda como mejora continua medir el rendimiento y validar las métricas de negocio con los usuarios.

# **5. Redacción, fuentes y citas**

## **5.1 Criterios de redacción y citación**

El informe se redactó en español con un lenguaje claro y formal; la
reflexión personal se escribió en primera persona. Las fuentes se citan
con el formato APA (7.ª edición): sistema autor-fecha dentro del texto y
lista de referencias al final. Las ideas de las fuentes se presentaron
con palabras propias y se indica la página cuando se remite a una parte
específica. Los materiales de clase sin fecha se citan con (s. f.).

## **5.2 Fuentes consultadas**

La Tabla 6 resume las fuentes revisadas, lo que se recuperó de cada una
y cómo se aplica al proyecto.

**Tabla 6.** Fuentes consultadas y aplicación al proyecto

| **Fuente**                                                                                          | **Lo recuperado**                                                       | **Aplicación al proyecto**                                      |
| --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------- |
| Herrera Uribe y Valencia Ayala (2007). _Manifiesto ágil_                                            | Valores y principios ágiles; entregas cortas y respuesta al cambio.     | Organización por MVP 1 y MVP 2 y retroalimentación del negocio. |
| Schwaber y Sutherland (2020). _The Scrum Guide_                                                     | Scrum, Sprint, Product Backlog, revisión y retrospectiva.               | Planificación de historias y entregas incrementales.            |
| Project Management Institute y Agile Alliance (2017). _Guía práctica de Ágil_                       | Producto mínimo viable, reuniones breves y equipos auto-organizados.    | Priorización del MVP y reflexión por Sprint.                    |
| Uribe Berríos (2021). _Design Thinking: Guía básica digital_                                        | Empatizar y definir a partir de las personas.                           | Perfiles de Rosa, Marco y Carmen.                               |
| Acosta Gonzaga et al. (2006). Arquitecturas en n-capas                                              | Separación de presentación, negocio y datos.                            | Arquitectura de tres capas y responsabilidades por carpeta.     |
| IDAT (s. f.). _Guía ABP 01_                                                                         | Lean Inception, canvas y métricas de validación.                        | Visión, funcionalidades, MVP y métricas del proyecto.           |
| MDN Web Docs (s. f.-a, b, c)                                                                        | HTML, JavaScript y media queries.                                       | Estructura, interactividad y diseño responsive.                 |
| Node.js (s. f.). _About Node.js_                                                                    | Entorno de ejecución asíncrono orientado a eventos.                     | Servidor de la capa de Negocio.                                 |
| Oracle Corporation (s. f.). _MySQL 8.4 reference manual_                                            | Base de datos relacional y consistencia.                                | Capa de Datos y modelo normalizado.                             |
| Microsoft (s. f.). _Why did we build Visual Studio Code?_                                           | Editor multiplataforma con soporte para Node.js y JavaScript.           | Herramienta de desarrollo del equipo.                           |
| Documentación oficial de Express, Zod, JWT, bcryptjs, MariaDB, Vitest, Supertest, ESLint y Prettier | API, validación, autenticación, hash, base de datos, pruebas y calidad. | Implementación, seguridad y verificación del sistema.           |

## **5.3 Referencias**

Acosta Gonzaga, E., Álvarez Cedillo, J. A., & Gordillo Mejía, A. (2006).
Arquitecturas en n-capas: Un sistema adaptivo. _Polibits_, (34), 34--37.
http://www.redalyc.org/articulo.oa?id=402640447007

Becerril, C. (s. f.). _Lean Inception: Cómo alinear equipos para crear
el producto indicado_ \[Presentación\]. Devday4w.

Calderón Ferrández, S. (2022). _Aplicación web con React y Laravel para
plataforma académica en tiempo real_ \[Trabajo de fin de grado,
Universidad Miguel Hernández de Elche\].

Caroli, P. (s. f.). _Lean Inception: Day by day_ \[Infografía\].
https://www.caroli.org

_Caso aplicado de RUP: Clínica_ \[Material de clase\]. (s. f.).

Herrera Uribe, E., & Valencia Ayala, L. E. (2007). Del manifiesto ágil,
sus valores y principios. _Scientia et Technica, 13_(34), 381--385.
https://dialnet.unirioja.es/descarga/articulo/4809645.pdf

IDAT. (s. f.). _Guía ABP 01 -- Parte B: Lean Inception -- Caso de
portafolio de crédito_ \[Material de clase\]. Escuela de Educación
Superior Tecnológica Privada IDAT.

IZO. (s. f.). _Customer Journey: Experience Design Map (versión
resumida)_ \[Presentación de selección de herramientas de Experiencia de
Cliente\].

MDN Web Docs. (s. f.-a). _HTML: HyperText Markup Language_.
https://developer.mozilla.org/en-US/docs/Web/HTML

MDN Web Docs. (s. f.-b). _JavaScript_.
https://developer.mozilla.org/en-US/docs/Web/JavaScript

MDN Web Docs. (s. f.-c). _Media query fundamentals_.
https://developer.mozilla.org/en-US/docs/Learn/CSS/CSS_layout/Media_queries

Microsoft. (s. f.). _Why did we build Visual Studio Code?_ Visual Studio
Code Docs. https://code.visualstudio.com/docs/editor/whyvscode

Node.js. (s. f.). _About Node.js®_. https://nodejs.org/en/about

Oracle Corporation. (s. f.). _MySQL 8.4 reference manual: What is
MySQL?_ https://dev.mysql.com/doc/refman/8.4/en/what-is-mysql.html

Project Management Institute & Agile Alliance. (2017). _Guía práctica de
Ágil_. Project Management Institute.

Schwaber, K., & Sutherland, J. (2020). _The Scrum Guide: The definitive
guide to Scrum: The rules of the game_.
https://scrumguides.org/docs/scrumguide/v2020/2020-Scrum-Guide-US.pdf

Uribe Berríos, R. (2021). _Design Thinking: Guía básica digital_.
Instituto Nacional de Aprendizaje.

Auth0. (s. f.). _JSON Web Token introduction_. https://jwt.io/introduction

ESLint. (s. f.). _ESLint documentation_. https://eslint.org/docs/latest/

Express. (s. f.). _Express 4.x API_. https://expressjs.com/en/4x/api.html

MariaDB Foundation. (s. f.). _MariaDB documentation_. https://mariadb.com/kb/en/documentation/

npm. (s. f.). _bcryptjs_. https://www.npmjs.com/package/bcryptjs

npm. (s. f.). _mysql2_. https://www.npmjs.com/package/mysql2

Prettier. (s. f.). _Prettier documentation_. https://prettier.io/docs/

Sideway. (s. f.). _Zod documentation_. https://zod.dev

Supertest. (s. f.). _SuperTest documentation_. https://github.com/ladjs/supertest

Vitest. (s. f.). _Vitest guide_. https://vitest.dev/guide/
