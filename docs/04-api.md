# 04 — API

Base: `/api`. Autenticación por cookie httpOnly `surtia_token`.
Errores: `{ "error": "mensaje" }`.

## Auth

### `POST /api/auth/login`

```json
{ "email": "admin@surtia.local", "password": "admin123" }
```

Respuesta `200`:

```json
{
  "usuario": {
    "id_usuario": 1,
    "nombre": "Administrador",
    "email": "admin@surtia.local",
    "rol": "ADMINISTRADOR",
    "tiendas": [{ "id_tienda": 1, "nombre": "Tienda Principal" }]
  }
}
```

`401` credenciales inválidas; `403` usuario inactivo.

### `POST /api/auth/logout`

Limpia la cookie. `204`.

### `GET /api/auth/me`

`200` con el mismo `usuario`. `401` sin sesión.

## Tiendas (Admin)

- `GET /api/tiendas`
- `GET /api/tiendas/:id`
- `POST /api/tiendas` `{ "nombre", "direccion", "telefono", "activo" }`
- `PUT /api/tiendas/:id`
- `DELETE /api/tiendas/:id` (desactiva)

## Unidades de medida

- `GET /api/unidades` (autenticado)
- `GET /api/unidades/:id`
- `POST /api/unidades` (Admin) `{ "nombre", "abreviatura" }`
- `PUT /api/unidades/:id` (Admin)
- `DELETE /api/unidades/:id` (Admin; `409` si está asignada a productos)

## Productos

- `GET /api/productos?tienda_id=` (Admin ve costos; Empleado no)
- `POST /api/productos` (Admin)
  ```json
  {
    "codigo": "P001",
    "codigo_barras": "7750000000011",
    "nombre": "Arroz 1kg",
    "id_unidad": 1,
    "costo": 3.5,
    "precio": 5.0,
    "stock_minimo": 10,
    "imagen_url": "/uploads/productos/archivo.jpg",
    "stock_inicial": [
      {
        "id_tienda": 1,
        "cantidad": 20,
        "codigo_lote": "INICIAL-P001",
        "fecha_vencimiento": "2027-12-31"
      }
    ]
  }
  ```
  `stock_inicial` es opcional en la API, pero el formulario web exige al menos
  una tienda al crear un producto. Cada entrada genera un ajuste `CORRECCION`.
- `PUT /api/productos/:id` (Admin)
- `POST /api/uploads/productos` (Admin, multipart/form-data, campo `archivo`)
  Acepta JPG, PNG o WebP de hasta 2 MB. Devuelve `{ "url": "/uploads/productos/..." }`.
- `DELETE /api/productos/:id` (Admin, desactiva)
- `GET /api/productos/buscar?q=&tienda_id=` (POS/RMS)
  Devuelve productos con stock por lote; el Empleado no recibe `costo`.
- La búsqueda del topbar de RMS está disponible en Productos y Stock/Kardex y
  filtra por código, código de barras o nombre. POS mantiene su buscador propio.

## Stock

- `GET /api/stock?tienda_id=` → filas de `v_stock_actual`.
- `GET /api/stock/kardex?tienda_id=&id_producto=&desde=&hasta=` → filas de `v_kardex`.
- `POST /api/stock/ajustes` (Admin)
  ```json
  {
    "tienda_id": 1,
    "motivo": "MERMA",
    "observacion": "Producto dañado",
    "items": [{ "id_lote": 1, "cantidad": 2, "tipo": "SALIDA" }]
  }
  ```

## Ventas

### `POST /api/ventas` (POS)

```json
{
  "tienda_id": 1,
  "medio_pago": "EFECTIVO",
  "monto_recibido": 20,
  "id_caja_sesion": 1,
  "items": [{ "id_producto": 1, "cantidad": 2 }]
}
```

- `EFECTIVO`: exige `monto_recibido >= total`; calcula `vuelto`.
- `YAPE`, `PLIN`, `TARJETA`: `monto_recibido` se registra igual al total y `vuelto = 0`.
- `id_caja_sesion` es opcional; POS lo envía si hay caja abierta.

Respuesta `201`:

```json
{
  "id_venta": 1,
  "numero_comprobante": "B001-20261130-1234",
  "total": 10,
  "monto_recibido": 20,
  "vuelto": 10,
  "medio_pago": "EFECTIVO",
  "detalle": [
    {
      "id_lote": 1,
      "id_producto": 1,
      "nombre": "Arroz 1kg",
      "cantidad": 2,
      "precio_unitario": 5,
      "subtotal": 10
    }
  ]
}
```

`409` stock insuficiente; `400` efectivo menor al total; `403` tienda no asignada.

- `GET /api/ventas?tienda_id=&desde=&hasta=` (Admin)
- `GET /api/ventas/:id`
- `GET /api/ventas/:id/ticket` → datos para imprimir comprobante interno.
- `POST /api/ventas/:id/anular` (Admin) → estado `ANULADA`; el stock se repone
  automáticamente porque `v_kardex` excluye ventas anuladas. `409` si ya estaba anulada.

## Proveedores (Admin, MVP 2)

- `GET /api/proveedores`
- `GET /api/proveedores/:id`
- `POST /api/proveedores` `{ "razon_social", "ruc", "telefono", "email", "direccion" }`
- `PUT /api/proveedores/:id`
- `DELETE /api/proveedores/:id` (desactiva)

## Compras (Admin, MVP 2)

- `GET /api/compras?tienda_id=&id_proveedor=&desde=&hasta=`
- `GET /api/compras/:id`
- `POST /api/compras`
  ```json
  {
    "id_proveedor": 1,
    "tienda_id": 1,
    "id_pedido": 2,
    "items": [
      {
        "id_producto": 1,
        "cantidad": 10,
        "costo_unitario": 3.5,
        "codigo_lote": "L-ARROZ-2026-03",
        "fecha_vencimiento": "2027-06-30"
      }
    ]
  }
  ```
  - Si el lote no existe para el producto, se crea.
  - Si se envía `id_pedido`, el pedido pasa a `RECIBIDO`.
  - La compra suma stock a través de `v_kardex` (origen `COMPRA`).

## Pedidos a proveedores (Admin, MVP 2)

- `GET /api/pedidos?tienda_id=&id_proveedor=&estado=`
- `GET /api/pedidos/:id`
- `POST /api/pedidos`
  ```json
  {
    "id_proveedor": 1,
    "tienda_id": 1,
    "observacion": "Reposición semanal",
    "items": [{ "id_producto": 1, "cantidad": 10, "costo_unitario_estimado": 3.5 }]
  }
  ```
  Crea el pedido en `BORRADOR`.
- `PATCH /api/pedidos/:id/estado` `{ "estado": "ENVIADO" | "CANCELADO" }`.
  `RECIBIDO` solo se alcanza registrando una compra con `id_pedido`.

## Caja (MVP 2)

- `GET /api/caja/actual?tienda_id=` (autenticado con acceso a la tienda)
  Devuelve la sesión abierta o `null`.
- `GET /api/caja?tienda_id=` (Admin) → historial con `v_caja_resumen`.
- `POST /api/caja/abrir` (Admin) `{ "tienda_id": 1, "monto_inicial": 100 }`
  `409` si ya hay una caja abierta en la tienda.
- `POST /api/caja/cerrar` (Admin) `{ "id_caja_sesion": 1, "monto_final": 180 }`
  Devuelve `ventas_efectivo`, `efectivo_esperado` y `diferencia`.

## Reportes (Admin)

- `GET /api/reportes/ventas?tienda_id=&desde=&hasta=`
- `GET /api/reportes/stock-bajo?tienda_id=`

## Usuarios (Admin)

- `GET /api/usuarios`
- `POST /api/usuarios` `{ "nombre", "email", "password", "id_rol", "tiendas": [1] }`
- `PUT /api/usuarios/:id`
- `DELETE /api/usuarios/:id` (desactiva)

## Códigos de estado

| Código          | Uso                                                     |
| --------------- | ------------------------------------------------------- |
| 200 / 201 / 204 | éxito                                                   |
| 400             | validación                                              |
| 401             | sin sesión / credenciales                               |
| 403             | rol o tienda no autorizada                              |
| 404             | recurso inexistente                                     |
| 409             | conflicto (stock insuficiente, duplicado, caja abierta) |
| 500             | error inesperado                                        |
