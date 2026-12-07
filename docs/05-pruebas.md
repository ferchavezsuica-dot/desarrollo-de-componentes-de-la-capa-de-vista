# 05 — Pruebas

Stack: **Vitest** + **Supertest**. Las pruebas unitarias corren siempre; las de
integración requieren DB real y se habilitan con `SURTIA_TEST_DB=1`.

```bash
npm test                       # unitarias (integración se omite sin DB)
SURTIA_TEST_DB=1 npm test      # todo, con DB
npm run test:integration       # solo integración
npm run test:coverage
```

## Matriz de cobertura

| Archivo                               | Casos                                                           | CA          |
| ------------------------------------- | --------------------------------------------------------------- | ----------- |
| `tests/integration/auth.test.js`      | login, logout, sin token, rol denegado                          | —           |
| `tests/integration/producto.test.js`  | producto con `stock_minimo`                                     | CA1         |
| `tests/integration/unidad.test.js`    | CRUD de unidades y protección de unidades en uso                | HU-05       |
| `tests/integration/tienda.test.js`    | CRUD de tiendas y permisos                                      | HU-03       |
| `tests/integration/usuario.test.js`   | usuario con tiendas, duplicados y desactivación                 | HU-12       |
| `tests/integration/venta.test.js`     | stock, rechazo, efectivo/vuelto/ticket, YAPE, anulación, kardex | CA2–CA6     |
| `tests/integration/stock.test.js`     | ajuste y `v_stock_actual`                                       | CA6         |
| `tests/integration/compra.test.js`    | compra, lote nuevo y suma de stock                              | CA6 / HU-13 |
| `tests/integration/pedido.test.js`    | pedido, estados y recepción con compra                          | HU-14       |
| `tests/integration/caja.test.js`      | apertura, cierre, duplicado y permisos                          | HU-14       |
| `tests/integration/proveedor.test.js` | CRUD de proveedores                                             | HU-13       |
| `tests/integration/reporte.test.js`   | `v_venta_total` y periodo                                       | —           |
| `tests/integration/schema.test.js`    | 18 tablas, 7 vistas, sin derivadas                              | —           |
| `tests/unit/`                         | utilidades (vuelto, comprobante)                                | CA4         |

## Estrategia

1. **Unitarias**: funciones puras (cálculo de vuelto, formato de comprobante,
   normalización de búsqueda). No tocan DB.
2. **Integración**: levantan `src/app.js` con Supertest y usan la DB indicada por
   `.env`. Cada archivo crea productos/registros con códigos únicos y limpia el
   estado de caja antes de abrir una sesión. `afterAll` cierra el pool.
3. **Esquema**: consultas a `information_schema` para validar tablas, vistas y
   ausencia de columnas derivadas.

Resultado actual: **60 pruebas en total: 53 de integración + 7 unitarias** en verde.

## Criterios de aceptación

- **CA1**: POST producto guarda `stock_minimo` y se lee de vuelta.
- **CA2**: tras vender, `v_stock_actual.cantidad` baja en la cantidad vendida.
- **CA3**: vender más que el stock devuelve 409 y no crea filas.
- **CA4**: `monto_recibido >= total`; `vuelto = recibido − total`; ticket disponible.
- **CA5**: Empleado recibe 403 en RMS/reportes y no recibe `costo`.
- **CA6**: `v_kardex` contiene la venta (SALIDA), la compra (ENTRADA) y el ajuste.

## Datos de prueba

Se usan los datos del `seed` (Administrador, Empleado, productos y lotes). Las
pruebas que modifican stock lo restauran con un ajuste de `CORRECCION` o trabajan
sobre productos creados por la propia prueba.
