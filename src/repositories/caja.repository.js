'use strict';

const { pool } = require('../db/pool');

const BASE_SELECT = `
  SELECT cs.id_caja_sesion, cs.id_tienda, cs.id_usuario_apertura,
         cs.id_usuario_cierre, cs.fecha_apertura, cs.monto_inicial,
         cs.fecha_cierre, cs.monto_final, cs.estado,
         t.nombre AS tienda,
         ua.nombre AS usuario_apertura,
         uc.nombre AS usuario_cierre,
         COALESCE(vcr.ventas_efectivo, 0) AS ventas_efectivo
    FROM caja_sesion cs
    JOIN tienda t ON t.id_tienda = cs.id_tienda
    JOIN usuario ua ON ua.id_usuario = cs.id_usuario_apertura
    LEFT JOIN usuario uc ON uc.id_usuario = cs.id_usuario_cierre
    LEFT JOIN v_caja_resumen vcr ON vcr.id_caja_sesion = cs.id_caja_sesion
`;

async function create(conn, data) {
  const [result] = await conn.query(
    `INSERT INTO caja_sesion
       (id_tienda, id_usuario_apertura, monto_inicial, estado)
     VALUES (?, ?, ?, 'ABIERTA')`,
    [data.id_tienda, data.id_usuario_apertura, data.monto_inicial],
  );
  return result.insertId;
}

async function findOpenByTienda(idTienda) {
  const [rows] = await pool.query(
    `${BASE_SELECT} WHERE cs.id_tienda = ? AND cs.estado = 'ABIERTA' LIMIT 1`,
    [idTienda],
  );
  return rows[0] || null;
}

async function lockTienda(conn, idTienda) {
  await conn.query('SELECT id_tienda FROM tienda WHERE id_tienda = ? FOR UPDATE', [
    idTienda,
  ]);
}

async function findOpenByTiendaForUpdate(conn, idTienda) {
  const [rows] = await conn.query(
    `SELECT id_caja_sesion, id_tienda, estado
       FROM caja_sesion
      WHERE id_tienda = ? AND estado = 'ABIERTA'
      LIMIT 1
      FOR UPDATE`,
    [idTienda],
  );
  return rows[0] || null;
}

async function findByIdForUpdate(conn, id) {
  const [rows] = await conn.query(
    `SELECT id_caja_sesion, id_tienda, estado, monto_inicial
       FROM caja_sesion
      WHERE id_caja_sesion = ?
      LIMIT 1
      FOR UPDATE`,
    [id],
  );
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await pool.query(`${BASE_SELECT} WHERE cs.id_caja_sesion = ? LIMIT 1`, [
    id,
  ]);
  return rows[0] || null;
}

async function list(idTienda) {
  const [rows] = await pool.query(
    `${BASE_SELECT} WHERE cs.id_tienda = ? ORDER BY cs.fecha_apertura DESC LIMIT 200`,
    [idTienda],
  );
  return rows;
}

async function close(conn, id, data) {
  await conn.query(
    `UPDATE caja_sesion
        SET id_usuario_cierre = ?, fecha_cierre = NOW(),
            monto_final = ?, estado = 'CERRADA'
      WHERE id_caja_sesion = ?`,
    [data.id_usuario_cierre, data.monto_final, id],
  );
}

module.exports = {
  create,
  lockTienda,
  findOpenByTienda,
  findOpenByTiendaForUpdate,
  findByIdForUpdate,
  findById,
  list,
  close,
};
