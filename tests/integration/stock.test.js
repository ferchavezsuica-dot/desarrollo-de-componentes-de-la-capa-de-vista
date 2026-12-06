import { it, expect, beforeAll } from 'vitest';
import {
  app,
  describeDb,
  request,
  login,
  createTestProduct,
  getStock,
} from '../helpers.js';

describeDb('Stock y kardex', () => {
  let admin;

  beforeAll(async () => {
    admin = request.agent(app);
    const response = await login(admin, 'admin@surtia.local', 'admin123');
    expect(response.status).toBe(200);
  });

  it('un ajuste SALIDA descuenta stock y aparece en el kardex', async () => {
    const product = await createTestProduct({ stock: 20 });
    expect(await getStock(1, product.idLote)).toBe(20);

    const response = await admin.post('/api/stock/ajustes').send({
      tienda_id: 1,
      motivo: 'MERMA',
      observacion: 'Prueba de ajuste',
      items: [{ id_lote: product.idLote, cantidad: 5, tipo: 'SALIDA' }],
    });

    expect(response.status).toBe(201);
    expect(await getStock(1, product.idLote)).toBe(15);

    const kardex = await admin.get(
      `/api/stock/kardex?tienda_id=1&id_producto=${product.idProducto}`,
    );
    const movement = kardex.body.find(
      (row) => row.origen === 'AJUSTE' && row.tipo === 'SALIDA',
    );
    expect(movement).toBeTruthy();
    expect(Number(movement.cantidad)).toBe(5);
  });

  it('rechaza un ajuste SALIDA mayor al stock disponible', async () => {
    const product = await createTestProduct({ stock: 2 });

    const response = await admin.post('/api/stock/ajustes').send({
      tienda_id: 1,
      motivo: 'PERDIDA',
      items: [{ id_lote: product.idLote, cantidad: 5, tipo: 'SALIDA' }],
    });

    expect(response.status).toBe(409);
    expect(await getStock(1, product.idLote)).toBe(2);
  });

  it('un ajuste ENTRADA incrementa el stock', async () => {
    const product = await createTestProduct({ stock: 1 });

    const response = await admin.post('/api/stock/ajustes').send({
      tienda_id: 1,
      motivo: 'CORRECCION',
      items: [{ id_lote: product.idLote, cantidad: 4, tipo: 'ENTRADA' }],
    });

    expect(response.status).toBe(201);
    expect(await getStock(1, product.idLote)).toBe(5);
  });

  it('el Empleado no puede registrar ajustes', async () => {
    const empleado = request.agent(app);
    await login(empleado, 'empleado@surtia.local', 'empleado123');

    const response = await empleado.post('/api/stock/ajustes').send({
      tienda_id: 1,
      motivo: 'MERMA',
      items: [{ id_lote: 1, cantidad: 1, tipo: 'SALIDA' }],
    });

    expect(response.status).toBe(403);
  });
});
