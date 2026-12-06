---
name: pos-rms
description: Dominio de los módulos POS.NET y RMS.NET de SURTIA, roles, flujos y reglas de venta/stock. Úsala al implementar funcionalidad de negocio.
---

# POS.NET y RMS.NET

## Módulos

- **POS.NET**: caja. Vender, escanear/buscar, carrito, total, efectivo, vuelto,
  confirmar, comprobante interno, descuento de stock.
- **RMS.NET**: back office. Productos, precios, stock, kardex, ajustes, compras,
  pedidos, proveedores, reportes, usuarios, roles.

Comparten backend y base de datos. El launcher muestra tarjetas según rol.

## Roles

- **ADMINISTRADOR**: RMS, reportes, configuración; puede usar POS. Puede tener
  varias tiendas.
- **EMPLEADO**: POS y consulta de stock; no ve costos ni reportes. Una tienda.
- No existe "Product Owner".
- "Encargado" = ADMINISTRADOR con acceso a una tienda.

## Venta (POS)

1. Buscar/escanear por `codigo`, `codigo_barras` o `nombre`.
2. Agregar al carrito con cantidad; total = Σ cantidad × `producto.precio`.
3. Cobro en efectivo: `monto_recibido >= total`; vuelto = recibido − total.
4. Confirmar en transacción:
   - `SELECT ... FROM lote WHERE id_producto IN (...) FOR UPDATE`
   - consultar `v_stock_actual`
   - si falta stock -> rollback y 409
   - `INSERT venta` (con `id_medio_pago` EFECTIVO y `monto_recibido`)
   - `INSERT detalle_venta` (con `precio_unitario` histórico)
5. Generar `numero_comprobante` interno único por tienda.
6. Imprimir ticket; iniciar nueva venta.

## Stock y kardex

- Stock actual: `v_stock_actual` (agrega movimientos por tienda/lote/producto).
- Kardex: `v_kardex` (VENTA=SALIDA, COMPRA=ENTRADA, AJUSTE=ENTRADA/SALIDA).
- Stock bajo: `v_stock_bajo` compara con `producto.stock_minimo`.
- Ajustes: `ajuste_stock` + `detalle_ajuste` (MERMA, VENCIMIENTO, PERDIDA, CORRECCION).
- Nunca escribir en `stock` ni `kardex`: no existen como tablas.

## Reglas

- No devoluciones en MVP 1.
- MVP 1 solo EFECTIVO; la tabla `medio_pago` ya tiene YAPE, PLIN, TARJETA.
- Comprobante interno, no fiscal.
- Compras, pedidos, proveedores y caja son MVP 2.
- `total`, `subtotal`, `vuelto` y `saldo` nunca se almacenan.
