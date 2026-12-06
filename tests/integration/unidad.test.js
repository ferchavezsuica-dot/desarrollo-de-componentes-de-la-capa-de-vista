import { it, expect, beforeAll } from 'vitest';
import { app, describeDb, request, login } from '../helpers.js';

describeDb('Unidades de medida', () => {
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

  it('crea, actualiza y elimina una unidad sin productos', async () => {
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    const created = await admin.post('/api/unidades').send({
      nombre: `DOCENA ${suffix}`,
      abreviatura: 'DOC',
    });
    expect(created.status).toBe(201);
    expect(created.body.nombre).toBe(`DOCENA ${suffix}`);

    const updated = await admin.put(`/api/unidades/${created.body.id_unidad}`).send({
      abreviatura: 'DZ',
    });
    expect(updated.status).toBe(200);
    expect(updated.body.abreviatura).toBe('DZ');

    const list = await admin.get('/api/unidades');
    expect(list.status).toBe(200);
    expect(list.body.some((u) => u.id_unidad === created.body.id_unidad)).toBe(true);

    const removed = await admin.del(`/api/unidades/${created.body.id_unidad}`);
    expect(removed.status).toBe(200);
    expect(removed.body.eliminada).toBe(true);
  });

  it('no elimina una unidad asignada a productos', async () => {
    const response = await admin.del('/api/unidades/1');
    expect(response.status).toBe(409);
  });

  it('el Empleado puede listar pero no modificar unidades', async () => {
    const list = await empleado.get('/api/unidades');
    expect(list.status).toBe(200);

    const create = await empleado.post('/api/unidades').send({
      nombre: 'PROHIBIDA',
      abreviatura: 'PRH',
    });
    expect(create.status).toBe(403);
  });
});
