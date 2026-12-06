import { it, expect } from 'vitest';
import { app, describeDb, request, login, loginAs } from '../helpers.js';

describeDb('Auth', () => {
  it('login de administrador devuelve usuario y cookie httpOnly', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@surtia.local', password: 'admin123' });

    expect(response.status).toBe(200);
    expect(response.body.usuario.rol).toBe('ADMINISTRADOR');
    expect(response.body.usuario.password_hash).toBeUndefined();

    const cookie = (response.headers['set-cookie'] || []).join(';');
    expect(cookie).toMatch(/surtia_token/);
    expect(cookie.toLowerCase()).toMatch(/httponly/);
    expect(cookie.toLowerCase()).toMatch(/samesite=strict/);
  });

  it('rechaza credenciales inválidas', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@surtia.local', password: 'incorrecta' });

    expect(response.status).toBe(401);
    expect(response.body.error).toBeTruthy();
  });

  it('rechaza /me sin token', async () => {
    const response = await request(app).get('/api/auth/me');
    expect(response.status).toBe(401);
  });

  it('logout invalida la sesión', async () => {
    const { agent, response } = await loginAs('admin@surtia.local', 'admin123');
    expect(response.status).toBe(200);

    const meBefore = await agent.get('/api/auth/me');
    expect(meBefore.status).toBe(200);

    const logout = await agent.post('/api/auth/logout');
    expect(logout.status).toBe(204);

    const meAfter = await agent.get('/api/auth/me');
    expect(meAfter.status).toBe(401);
  });

  it('el Empleado no accede a reportes ni usuarios', async () => {
    const { agent, response } = await loginAs('empleado@surtia.local', 'empleado123');
    expect(response.status).toBe(200);

    const reportes = await agent.get('/api/reportes/ventas?tienda_id=1');
    expect(reportes.status).toBe(403);

    const usuarios = await agent.get('/api/usuarios');
    expect(usuarios.status).toBe(403);
  });

  it('el Empleado puede consultar stock de su tienda', async () => {
    const { agent, response } = await loginAs('empleado@surtia.local', 'empleado123');
    expect(response.status).toBe(200);

    const stock = await agent.get('/api/stock?tienda_id=1');
    expect(stock.status).toBe(200);
    expect(Array.isArray(stock.body)).toBe(true);
  });

  it('login de empleado conserva el rol correcto', async () => {
    const { response } = await loginAs('empleado@surtia.local', 'empleado123');
    expect(response.status).toBe(200);
    expect(response.body.usuario.rol).toBe('EMPLEADO');
    expect(response.body.usuario.tiendas.length).toBeGreaterThan(0);
  });

  it('login por email inexistente devuelve 401', async () => {
    const agent = request.agent(app);
    const response = await login(agent, 'nadie@surtia.local', 'x');
    expect(response.status).toBe(401);
  });
});
