import { it, expect, beforeAll } from 'vitest';
import {
  app,
  describeDb,
  request,
  login,
  createTestProduct,
  getStock,
  db,
} from '../helpers.js';

describeDb('Compras (MVP 2)', () => {
  let admin;
  let empleado;
  let idProveedor;

  beforeAll(async () => {
    admin = request.agent(app);
    const adminLogin = await login(admin, 'admin@surtia.local', 'admin123');
    expect(adminLogin.status).toBe(200);

    empleado = request.agent(app);
    const empleadoLogin = await login(empleado, 'empleado@surtia.local', 'empleado123');
    expect(empleadoLogin.status).toBe(200);

    const proveedores = await admin.get('/api/proveedores');
    idProveedor = proveedores.body[0].id_proveedor;
  });

  it('registra una compra y suma stock en v_kardex', async () => {
    const product = await createTestProduct({ stock: 0 });
    expect(await getStock(1, product.idLote)).toBe(0);

    const response = await admin.post('/api/compras').send({
      id_proveedor: idProveedor,
      tienda_id: 1,
      items: [
        {
          id_producto: product.idProducto,
          cantidad: 7,
          costo_unitario: 3,
          codigo_lote: `L-${product.codigo}`,
        },
      ],
    });

    expect(response.status).toBe(201);
    expect(response.body.total).toBe(21);
    expect(response.body.detalle).toHaveLength(1);
    expect(await getStock(1, product.idLote)).toBe(7);

    const kardex = await admin.get(
      `/api/stock/kardex?tienda_id=1&id_producto=${product.idProducto}`,
    );
    const movement = kardex.body.find(
      (row) =>
        row.origen === 'COMPRA' &&
        Number(row.id_documento) === Number(response.body.id_compra),
    );
    expect(movement).toBeTruthy();
    expect(movement.tipo).toBe('ENTRADA');
    expect(Number(movement.cantidad)).toBe(7);
  });

  it('crea un lote nuevo cuando el código no existe', async () => {
    const product = await createTestProduct({ stock: 0 });
    const codigoLote = `NUEVO-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    const response = await admin.post('/api/compras').send({
      id_proveedor: idProveedor,
      tienda_id: 1,
      items: [
        {
          id_producto: product.idProducto,
          cantidad: 2,
          costo_unitario: 4.5,
          codigo_lote: codigoLote,
          fecha_vencimiento: '2027-12-31',
        },
      ],
    });
    expect(response.status).toBe(201);
    expect(response.body.detalle[0].codigo_lote).toBe(codigoLote);

    const stock = await db.query(
      'SELECT COALESCE(SUM(cantidad), 0) AS total FROM v_stock_actual WHERE id_tienda = ? AND id_producto = ?',
      [1, product.idProducto],
    );
    expect(Number(stock[0].total)).toBe(2);
  });

  it('el Empleado no puede listar ni registrar compras', async () => {
    const list = await empleado.get('/api/compras');
    expect(list.status).toBe(403);

    const create = await empleado.post('/api/compras').send({
      id_proveedor: idProveedor,
      tienda_id: 1,
      items: [],
    });
    expect(create.status).toBe(403);
  });
});
