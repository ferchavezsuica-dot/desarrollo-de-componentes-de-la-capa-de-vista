import fs from 'node:fs';
import path from 'node:path';
import { it, expect, beforeAll } from 'vitest';
import { app, describeDb, request, login } from '../helpers.js';

describeDb('Subida de imágenes de productos', () => {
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

  it('sube una imagen válida y devuelve su URL', async () => {
    const image = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZQmcAAAAASUVORK5CYII=',
      'base64',
    );
    const response = await admin
      .post('/api/uploads/productos')
      .attach('archivo', image, 'producto.png');

    expect(response.status).toBe(201);
    expect(response.body.url).toMatch(/^\/uploads\/productos\/.+\.png$/);

    const relative = response.body.url.replace(/^\//, '');
    expect(fs.existsSync(path.join(process.cwd(), 'public', relative))).toBe(true);
    fs.unlinkSync(path.join(process.cwd(), 'public', relative));
  });

  it('rechaza archivos que no son imágenes', async () => {
    const response = await admin
      .post('/api/uploads/productos')
      .attach('archivo', Buffer.from('no es una imagen'), 'archivo.txt');

    expect(response.status).toBe(400);
  });

  it('rechaza la subida sin archivo', async () => {
    const response = await admin.post('/api/uploads/productos');
    expect(response.status).toBe(400);
  });

  it('el Empleado no puede subir imágenes', async () => {
    const image = Buffer.from('fake');
    const response = await empleado
      .post('/api/uploads/productos')
      .attach('archivo', image, 'producto.png');
    expect(response.status).toBe(403);
  });
});
