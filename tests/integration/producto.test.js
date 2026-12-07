import { it, expect, beforeAll } from 'vitest';
import {
  app,
  db,
  describeDb,
  request,
  login,
  deactivateProduct,
  getStock,
} from '../helpers.js';

describeDb('Productos (CA1)', () => {
  let admin;
  let empleado;

  beforeAll(async () => {
    admin = request.agent(app);
    const adminLogin = await login(admin, 'admin@surtia.local', 'admin123');
    expect(adminLogin.status).toBe(200);

    empleado = request.agent(app);
    const empleadoLogin = await login(empleado, 'empleado@surtia.local', 'empleado123');
    expect(empleadoLogin.status).toBe(200);
  });

  it('CA1: guarda un producto con stock mínimo', async () => {
    const codigo = `CA1-${Date.now()}`;
    const response = await admin.post('/api/productos').send({
      codigo,
      codigo_barras: null,
      nombre: 'Producto CA1',
      id_unidad: 1,
      costo: 3,
      precio: 7,
      stock_minimo: 9,
    });

    expect(response.status).toBe(201);
    expect(response.body.stock_minimo).toBe(9);
    expect(response.body.precio).toBe(7);
    expect(response.body.codigo).toBe(codigo);

    const list = await admin.get('/api/productos');
    const found = list.body.find((product) => product.codigo === codigo);
    expect(found).toBeTruthy();
    expect(found.stock_minimo).toBe(9);

    await deactivateProduct(response.body.id_producto);
  });

  it('crea un producto con imagen y stock inicial en varias tiendas', async () => {
    const codigo = `STK-${Date.now()}`;
    const response = await admin.post('/api/productos').send({
      codigo,
      nombre: 'Producto con stock inicial',
      id_unidad: 1,
      precio: 8,
      imagen_url: '/uploads/productos/demo.png',
      stock_inicial: [
        { id_tienda: 1, cantidad: 5, codigo_lote: `INI1-${codigo}` },
        { id_tienda: 2, cantidad: 7, codigo_lote: `INI2-${codigo}` },
      ],
    });

    expect(response.status).toBe(201);
    expect(response.body.imagen_url).toBe('/uploads/productos/demo.png');
    expect(response.body.tiendas).toContain('Tienda Principal');
    expect(response.body.tiendas).toContain('Tienda Norte');

    const lotes = await db.query(
      'SELECT id_lote, codigo_lote FROM lote WHERE id_producto = ? ORDER BY id_lote',
      [response.body.id_producto],
    );
    expect(lotes).toHaveLength(2);
    const lote1 = lotes.find((lote) => lote.codigo_lote === `INI1-${codigo}`);
    const lote2 = lotes.find((lote) => lote.codigo_lote === `INI2-${codigo}`);
    expect(await getStock(1, lote1.id_lote)).toBe(5);
    expect(await getStock(2, lote2.id_lote)).toBe(7);

    await deactivateProduct(response.body.id_producto);
  });

  it('rechaza dos veces la misma tienda en el stock inicial', async () => {
    const codigo = `STKDUP-${Date.now()}`;
    const response = await admin.post('/api/productos').send({
      codigo,
      nombre: 'Producto duplicado de tienda',
      id_unidad: 1,
      precio: 5,
      stock_inicial: [
        { id_tienda: 1, cantidad: 2 },
        { id_tienda: 1, cantidad: 3 },
      ],
    });

    expect(response.status).toBe(400);
  });

  it('el Empleado no recibe costos ni puede crear productos', async () => {
    const list = await empleado.get('/api/productos');
    expect(list.status).toBe(200);
    expect(list.body.every((product) => !('costo' in product))).toBe(true);

    const create = await empleado.post('/api/productos').send({
      codigo: `EMP-${Date.now()}`,
      nombre: 'No permitido',
      id_unidad: 1,
      precio: 1,
    });
    expect(create.status).toBe(403);
  });

  it('rechaza productos con código duplicado', async () => {
    const codigo = `DUP-${Date.now()}`;
    const first = await admin.post('/api/productos').send({
      codigo,
      nombre: 'Duplicado 1',
      id_unidad: 1,
      precio: 1,
    });
    expect(first.status).toBe(201);

    const second = await admin.post('/api/productos').send({
      codigo,
      nombre: 'Duplicado 2',
      id_unidad: 1,
      precio: 1,
    });
    expect(second.status).toBe(409);

    await deactivateProduct(first.body.id_producto);
  });
});
