import { it, expect, beforeAll } from 'vitest';
import { app, describeDb, request, login } from '../helpers.js';

describeDb('Proveedores (MVP 2)', () => {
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

  it('crea, actualiza y desactiva un proveedor', async () => {
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    const created = await admin.post('/api/proveedores').send({
      razon_social: `Proveedor ${suffix} SAC`,
      ruc: String(Date.now()).slice(-11),
      telefono: '988777666',
      email: `proveedor.${suffix}@test.local`,
      direccion: 'Av. Proveedor 123',
    });
    expect(created.status).toBe(201);
    expect(created.body.activo).toBe(1);

    const updated = await admin
      .put(`/api/proveedores/${created.body.id_proveedor}`)
      .send({
        telefono: '977666555',
      });
    expect(updated.status).toBe(200);
    expect(updated.body.telefono).toBe('977666555');

    const removed = await admin.del(`/api/proveedores/${created.body.id_proveedor}`);
    expect(removed.status).toBe(200);
    expect(removed.body.activo).toBe(false);
  });

  it('el Empleado no accede a proveedores', async () => {
    const response = await empleado.get('/api/proveedores');
    expect(response.status).toBe(403);
  });
});
