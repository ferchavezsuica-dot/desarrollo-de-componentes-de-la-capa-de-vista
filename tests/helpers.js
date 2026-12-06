import { describe } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import db from '../src/db/pool.js';

export const RUN_DB = process.env.SURTIA_TEST_DB === '1';
export const describeDb = RUN_DB ? describe : describe.skip;

export { app, db, request };

export function makeAgent() {
  return request.agent(app);
}

export async function login(agent, email, password) {
  return agent.post('/api/auth/login').send({ email, password });
}

export async function loginAs(email, password) {
  const agent = makeAgent();
  const response = await login(agent, email, password);
  return { agent, response, user: response.body ? response.body.usuario : null };
}

export function hoy() {
  const date = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export async function createTestProduct(options = {}) {
  const idTienda = options.idTienda || 1;
  const idUsuario = options.idUsuario || 1;
  const codigo =
    options.codigo || `T-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
  const precio = options.precio ?? 5;
  const costo = options.costo ?? 2;
  const stock = options.stock ?? 10;
  const stockMinimo = options.stockMinimo ?? 5;

  return db.withTransaction(async (conn) => {
    const [producto] = await conn.query(
      `INSERT INTO producto
         (codigo, codigo_barras, nombre, id_unidad, costo, precio, stock_minimo, activo)
       VALUES (?, ?, ?, 1, ?, ?, ?, TRUE)`,
      [codigo, null, options.nombre || `Producto ${codigo}`, costo, precio, stockMinimo],
    );

    const [lote] = await conn.query(
      `INSERT INTO lote (id_producto, codigo_lote, fecha_vencimiento)
       VALUES (?, ?, NULL)`,
      [producto.insertId, `L-${codigo}`],
    );

    let idAjuste = null;
    if (stock > 0) {
      const [ajuste] = await conn.query(
        `INSERT INTO ajuste_stock (id_tienda, id_usuario, motivo, observacion)
         VALUES (?, ?, 'CORRECCION', 'Stock de prueba')`,
        [idTienda, idUsuario],
      );
      await conn.query(
        `INSERT INTO detalle_ajuste (id_ajuste, id_lote, cantidad, tipo)
         VALUES (?, ?, ?, 'ENTRADA')`,
        [ajuste.insertId, lote.insertId, stock],
      );
      idAjuste = ajuste.insertId;
    }

    return {
      idProducto: producto.insertId,
      idLote: lote.insertId,
      idAjuste,
      codigo,
      precio,
    };
  });
}

export async function getStock(idTienda, idLote) {
  const rows = await db.query(
    `SELECT cantidad FROM v_stock_actual WHERE id_tienda = ? AND id_lote = ?`,
    [idTienda, idLote],
  );
  return rows[0] ? Number(rows[0].cantidad) : 0;
}

export async function deactivateProduct(idProducto) {
  await db.query('UPDATE producto SET activo = FALSE WHERE id_producto = ?', [
    idProducto,
  ]);
}
