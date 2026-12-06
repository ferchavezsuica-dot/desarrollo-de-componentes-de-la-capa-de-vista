import { it, expect, beforeAll } from 'vitest';
import {
  app,
  describeDb,
  request,
  login,
  createTestProduct,
  db,
  hoy,
} from '../helpers.js';

describeDb('Reportes', () => {
  let admin;

  beforeAll(async () => {
    admin = request.agent(app);
    const response = await login(admin, 'admin@surtia.local', 'admin123');
    expect(response.status).toBe(200);
  });

  it('v_venta_total coincide con la venta y el reporte por periodo', async () => {
    const product = await createTestProduct({ precio: 10, stock: 10 });
    const sale = await admin.post('/api/ventas').send({
      tienda_id: 1,
      medio_pago: 'EFECTIVO',
      monto_recibido: 30,
      items: [{ id_producto: product.idProducto, cantidad: 2 }],
    });
    expect(sale.status).toBe(201);

    const totales = await db.query('SELECT total FROM v_venta_total WHERE id_venta = ?', [
      sale.body.id_venta,
    ]);
    expect(Number(totales[0].total)).toBe(20);

    const fecha = hoy();
    const reporte = await admin.get(
      `/api/reportes/ventas?tienda_id=1&desde=${fecha}&hasta=${fecha}`,
    );
    expect(reporte.status).toBe(200);
    expect(reporte.body.resumen.cantidad_ventas).toBeGreaterThanOrEqual(1);
    expect(reporte.body.resumen.total).toBeGreaterThanOrEqual(20);
    expect(Array.isArray(reporte.body.por_dia)).toBe(true);
  });

  it('el reporte de stock bajo incluye productos bajo el mínimo', async () => {
    const product = await createTestProduct({ stock: 1, stockMinimo: 5 });

    const response = await admin.get('/api/reportes/stock-bajo?tienda_id=1');
    expect(response.status).toBe(200);
    const found = response.body.find(
      (row) => Number(row.id_producto) === product.idProducto,
    );
    expect(found).toBeTruthy();
    expect(Number(found.cantidad)).toBeLessThanOrEqual(Number(found.stock_minimo));
  });
});
