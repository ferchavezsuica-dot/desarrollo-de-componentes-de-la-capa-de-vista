import { it, expect, beforeAll } from 'vitest';
import { app, describeDb, request, login } from '../helpers.js';

describeDb('Usuarios y tiendas asignadas (HU-12)', () => {
  let admin;

  beforeAll(async () => {
    admin = request.agent(app);
    const response = await login(admin, 'admin@surtia.local', 'admin123');
    expect(response.status).toBe(200);
  });

  it('crea un usuario con tiendas, lo actualiza y lo desactiva', async () => {
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const email = `empleado.${suffix}@surtia.local`;

    const created = await admin.post('/api/usuarios').send({
      nombre: `Empleado ${suffix}`,
      email,
      password: 'clave123',
      id_rol: 2,
      tiendas: [1],
    });
    expect(created.status).toBe(201);
    expect(created.body.email).toBe(email);
    expect(created.body.tiendas.map((t) => Number(t.id_tienda))).toEqual([1]);

    const updated = await admin.put(`/api/usuarios/${created.body.id_usuario}`).send({
      tiendas: [1, 2],
    });
    expect(updated.status).toBe(200);
    expect(updated.body.tiendas.map((t) => Number(t.id_tienda)).sort()).toEqual([1, 2]);

    const removed = await admin.del(`/api/usuarios/${created.body.id_usuario}`);
    expect(removed.status).toBe(200);
    expect(removed.body.activo).toBe(false);
  });

  it('rechaza email duplicado', async () => {
    const response = await admin.post('/api/usuarios').send({
      nombre: 'Duplicado',
      email: 'admin@surtia.local',
      password: 'clave123',
      id_rol: 2,
      tiendas: [1],
    });
    expect(response.status).toBe(409);
  });
});
