'use strict';

const { pool } = require('../db/pool');

async function list() {
  const [rows] = await pool.query(
    `SELECT id_tienda, nombre, direccion, telefono, activo
       FROM tienda
      ORDER BY nombre`,
  );
  return rows;
}

async function findById(id) {
  const [rows] = await pool.query(
    `SELECT id_tienda, nombre, direccion, telefono, activo
       FROM tienda WHERE id_tienda = ? LIMIT 1`,
    [id],
  );
  return rows[0] || null;
}

async function create(conn, data) {
  const [result] = await conn.query(
    `INSERT INTO tienda (nombre, direccion, telefono, activo) VALUES (?, ?, ?, ?)`,
    [data.nombre, data.direccion || null, data.telefono || null, data.activo !== false],
  );
  return result.insertId;
}

async function update(conn, id, fields) {
  const sets = [];
  const values = [];
  for (const key of ['nombre', 'direccion', 'telefono', 'activo']) {
    if (fields[key] !== undefined) {
      sets.push(`${key} = ?`);
      values.push(fields[key]);
    }
  }
  if (sets.length === 0) return;
  values.push(id);
  await conn.query(`UPDATE tienda SET ${sets.join(', ')} WHERE id_tienda = ?`, values);
}

async function deactivate(conn, id) {
  await conn.query('UPDATE tienda SET activo = FALSE WHERE id_tienda = ?', [id]);
}

module.exports = { list, findById, create, update, deactivate };
