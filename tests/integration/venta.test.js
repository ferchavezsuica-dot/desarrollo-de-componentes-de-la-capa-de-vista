import { it, expect, beforeAll } from 'vitest';
import {
  app,
  describeDb,
  request,
  login,
  createTestProduct,
  getStock,
} from '../helpers.js';

describeDb('Ventas POS (CA2-CA6)', () => {
  let empleado;
  let admin;

  beforeAll(async () => {
    empleado = request.agent(app);
    const empleadoLogin = await login(empleado, 'empleado@surtia.local', 'empleado123');
    expect(empleadoLogin.status).toBe(200);

    admin = request.agent(app);
    const adminLogin = await login(admin, 'admin@surtia.local', 'admin123');
    expect(adminLogin.status).toBe(200);
  });

  it('CA2: la venta descuenta stock en v_stock_actual', async () => {
    const product = await createTestProduct({ precio: 5, stock: 10 });
    const before = await getStock(1, product.idLote);

    const response = await empleado.post('/api/ventas').send({
      tienda_id: 1,
      medio_pago: 'EFECTIVO',
      monto_recibido: 20,
      items: [{ id_producto: product.idProducto, cantidad: 2 }],
    });

    expect(response.status).toBe(201);
    expect(response.body.total).toBe(10);
    expect(response.body.vuelto).toBe(10);
    expect(response.body.medio_pago).toBe('EFECTIVO');

    const after = await getStock(1, product.idLote);
    expect(after).toBe(before - 2);
  });

  it('CA3: rechaza la venta si la cantidad supera el stock', async () => {
    const product = await createTestProduct({ precio: 5, stock: 1 });

    const response = await empleado.post('/api/ventas').send({
      tienda_id: 1,
      medio_pago: 'EFECTIVO',
      monto_recibido: 100,
      items: [{ id_producto: product.idProducto, cantidad: 5 }],
    });

    expect(response.status).toBe(409);
    expect(await getStock(1, product.idLote)).toBe(1);
  });

  it('CA4: valida efectivo, calcula vuelto y genera ticket', async () => {
    const product = await createTestProduct({ precio: 4, stock: 5 });

    const sinEfectivo = await empleado.post('/api/ventas').send({
      tienda_id: 1,
      medio_pago: 'EFECTIVO',
      monto_recibido: 1,
      items: [{ id_producto: product.idProducto, cantidad: 1 }],
    });
    expect(sinEfectivo.status).toBe(400);

    const sale = await empleado.post('/api/ventas').send({
      tienda_id: 1,
      medio_pago: 'EFECTIVO',
      monto_recibido: 10,
      items: [{ id_producto: product.idProducto, cantidad: 2 }],
    });
    expect(sale.status).toBe(201);
    expect(sale.body.total).toBe(8);
    expect(sale.body.vuelto).toBe(2);

    const ticket = await empleado.get(`/api/ventas/${sale.body.id_venta}/ticket`);
    expect(ticket.status).toBe(200);
    expect(ticket.body.total).toBe(8);
    expect(ticket.body.vuelto).toBe(2);
    expect(ticket.body.detalle.length).toBeGreaterThan(0);
  });

  it('CA5: el Empleado no accede a reportes, ventas ni costos', async () => {
    const reportes = await empleado.get('/api/reportes/ventas?tienda_id=1');
    expect(reportes.status).toBe(403);

    const ventas = await empleado.get('/api/ventas?tienda_id=1');
    expect(ventas.status).toBe(403);

    const productos = await empleado.get('/api/productos');
    expect(productos.body.every((product) => !('costo' in product))).toBe(true);
  });

  it('CA6: v_kardex refleja la venta como SALIDA', async () => {
    const product = await createTestProduct({ precio: 6, stock: 10 });

    const sale = await empleado.post('/api/ventas').send({
      tienda_id: 1,
      medio_pago: 'EFECTIVO',
      monto_recibido: 20,
      items: [{ id_producto: product.idProducto, cantidad: 3 }],
    });
    expect(sale.status).toBe(201);

    const kardex = await admin.get(
      `/api/stock/kardex?tienda_id=1&id_producto=${product.idProducto}`,
    );
    expect(kardex.status).toBe(200);

    const movement = kardex.body.find(
      (row) => row.origen === 'VENTA' && Number(row.id_documento) === sale.body.id_venta,
    );
    expect(movement).toBeTruthy();
    expect(movement.tipo).toBe('SALIDA');
    expect(Number(movement.cantidad)).toBe(3);
  });

  it('acepta YAPE sin vuelto y registra el total como recibido', async () => {
    const product = await createTestProduct({ precio: 5, stock: 5 });
    const response = await empleado.post('/api/ventas').send({
      tienda_id: 1,
      medio_pago: 'YAPE',
      monto_recibido: 20,
      items: [{ id_producto: product.idProducto, cantidad: 1 }],
    });
    expect(response.status).toBe(201);
    expect(response.body.medio_pago).toBe('YAPE');
    expect(response.body.total).toBe(5);
    expect(response.body.monto_recibido).toBe(5);
    expect(response.body.vuelto).toBe(0);
  });

  it('anula una venta, repone stock y rechaza una segunda anulación', async () => {
    const product = await createTestProduct({ precio: 5, stock: 5 });

    const sale = await empleado.post('/api/ventas').send({
      tienda_id: 1,
      medio_pago: 'EFECTIVO',
      monto_recibido: 20,
      items: [{ id_producto: product.idProducto, cantidad: 2 }],
    });
    expect(sale.status).toBe(201);
    expect(await getStock(1, product.idLote)).toBe(3);

    const anulada = await admin.post(`/api/ventas/${sale.body.id_venta}/anular`);
    expect(anulada.status).toBe(200);
    expect(anulada.body.estado).toBe('ANULADA');
    expect(await getStock(1, product.idLote)).toBe(5);

    const segunda = await admin.post(`/api/ventas/${sale.body.id_venta}/anular`);
    expect(segunda.status).toBe(409);

    const empleadoIntenta = await empleado.post(
      `/api/ventas/${sale.body.id_venta}/anular`,
    );
    expect(empleadoIntenta.status).toBe(403);
  });
});
