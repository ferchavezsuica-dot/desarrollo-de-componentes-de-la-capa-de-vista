import { it, expect, beforeAll } from 'vitest';
import {
  app,
  describeDb,
  request,
  login,
  createTestProduct,
  getStock,
} from '../helpers.js';

describeDb('Pedidos a proveedores (MVP 2)', () => {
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

  it('crea un pedido y permite enviarlo y cancelarlo', async () => {
    const product = await createTestProduct({ stock: 0 });

    const created = await admin.post('/api/pedidos').send({
      id_proveedor: idProveedor,
      tienda_id: 1,
      observacion: 'Pedido de prueba',
      items: [
        {
          id_producto: product.idProducto,
          cantidad: 5,
          costo_unitario_estimado: 3,
        },
      ],
    });
    expect(created.status).toBe(201);
    expect(created.body.estado).toBe('BORRADOR');
    expect(created.body.total_estimado).toBe(15);

    const enviado = await admin
      .patch(`/api/pedidos/${created.body.id_pedido}/estado`)
      .send({ estado: 'ENVIADO' });
    expect(enviado.status).toBe(200);
    expect(enviado.body.estado).toBe('ENVIADO');

    const cancelado = await admin
      .patch(`/api/pedidos/${created.body.id_pedido}/estado`)
      .send({ estado: 'CANCELADO' });
    expect(cancelado.status).toBe(200);
    expect(cancelado.body.estado).toBe('CANCELADO');
  });

  it('una compra vinculada marca el pedido como RECIBIDO y suma stock', async () => {
    const product = await createTestProduct({ stock: 0 });

    const pedido = await admin.post('/api/pedidos').send({
      id_proveedor: idProveedor,
      tienda_id: 1,
      items: [
        {
          id_producto: product.idProducto,
          cantidad: 4,
          costo_unitario_estimado: 2,
        },
      ],
    });
    expect(pedido.status).toBe(201);

    const compra = await admin.post('/api/compras').send({
      id_proveedor: idProveedor,
      tienda_id: 1,
      id_pedido: pedido.body.id_pedido,
      items: [
        {
          id_producto: product.idProducto,
          cantidad: 4,
          costo_unitario: 2,
          codigo_lote: `L-${product.codigo}`,
        },
      ],
    });
    expect(compra.status).toBe(201);

    const pedidoActualizado = await admin.get(`/api/pedidos/${pedido.body.id_pedido}`);
    expect(pedidoActualizado.body.estado).toBe('RECIBIDO');
    expect(await getStock(1, product.idLote)).toBe(4);
  });

  it('el Empleado no accede a pedidos', async () => {
    const response = await empleado.get('/api/pedidos');
    expect(response.status).toBe(403);
  });
});
