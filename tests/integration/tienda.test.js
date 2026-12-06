import { it, expect, beforeAll } from 'vitest';
import { app, describeDb, request, login } from '../helpers.js';

describeDb('Tiendas (HU-03)', () => {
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

  it('crea, actualiza y desactiva una tienda', async () => {
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    const created = await admin.post('/api/tiendas').send({
      nombre: `Sucursal ${suffix}`,
      direccion: 'Av. Prueba 123',
      telefono: '999888777',
    });
    expect(created.status).toBe(201);
    expect(created.body.activo).toBe(1);

    const updated = await admin.put(`/api/tiendas/${created.body.id_tienda}`).send({
      direccion: 'Av. Actualizada 456',
    });
    expect(updated.status).toBe(200);
    expect(updated.body.direccion).toBe('Av. Actualizada 456');

    const removed = await admin.del(`/api/tiendas/${created.body.id_tienda}`);
    expect(removed.status).toBe(200);
    expect(removed.body.activo).toBe(false);
  });

  it('el Empleado puede listar tiendas pero no crear', async () => {
    const list = await empleado.get('/api/tiendas');
    expect(list.status).toBe(200);

    const create = await empleado.post('/api/tiendas').send({
      nombre: 'Tienda no permitida',
    });
    expect(create.status).toBe(403);
  });
});
