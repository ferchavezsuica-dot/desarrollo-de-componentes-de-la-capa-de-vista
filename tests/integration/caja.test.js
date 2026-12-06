import { it, expect, beforeAll } from 'vitest';
import { app, describeDb, request, login } from '../helpers.js';

describeDb('Caja (MVP 2)', () => {
  let admin;
  let empleado;

  beforeAll(async () => {
    admin = request.agent(app);
    const adminLogin = await login(admin, 'admin@surtia.local', 'admin123');
    expect(adminLogin.status).toBe(200);

    empleado = request.agent(app);
    const empleadoLogin = await login(empleado, 'empleado@surtia.local', 'empleado123');
    expect(empleadoLogin.status).toBe(200);

    const actual = await admin.get('/api/caja/actual?tienda_id=1');
    if (actual.body) {
      await admin.post('/api/caja/cerrar').send({
        id_caja_sesion: actual.body.id_caja_sesion,
        monto_final: actual.body.monto_inicial,
      });
    }
  });

  it('abre y cierra una sesión de caja', async () => {
    const abierta = await admin.post('/api/caja/abrir').send({
      tienda_id: 1,
      monto_inicial: 100,
    });
    expect(abierta.status).toBe(201);
    expect(abierta.body.estado).toBe('ABIERTA');
    expect(abierta.body.monto_inicial).toBe(100);
    expect(abierta.body.efectivo_esperado).toBe(100);

    const actual = await admin.get('/api/caja/actual?tienda_id=1');
    expect(actual.body.id_caja_sesion).toBe(abierta.body.id_caja_sesion);

    const duplicada = await admin.post('/api/caja/abrir').send({
      tienda_id: 1,
      monto_inicial: 50,
    });
    expect(duplicada.status).toBe(409);

    const cerrada = await admin.post('/api/caja/cerrar').send({
      id_caja_sesion: abierta.body.id_caja_sesion,
      monto_final: 100,
    });
    expect(cerrada.body.estado).toBe('CERRADA');
    expect(cerrada.body.diferencia).toBe(0);

    const sinCaja = await admin.get('/api/caja/actual?tienda_id=1');
    expect(sinCaja.body).toBeNull();
  });

  it('el Empleado consulta la caja actual pero no la administra', async () => {
    const actual = await empleado.get('/api/caja/actual?tienda_id=1');
    expect(actual.status).toBe(200);

    const abrir = await empleado.post('/api/caja/abrir').send({
      tienda_id: 1,
      monto_inicial: 10,
    });
    expect(abrir.status).toBe(403);
  });
});
