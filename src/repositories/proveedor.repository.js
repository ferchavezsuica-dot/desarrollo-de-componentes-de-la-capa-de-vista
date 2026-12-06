'use strict';

const { pool } = require('../db/pool');

async function list() {
  const [rows] = await pool.query(
    `SELECT id_proveedor, razon_social, ruc, telefono, email, direccion, activo
       FROM proveedor
      ORDER BY razon_social`,
  );
  return rows;
}

async function findById(id) {
  const [rows] = await pool.query(
    `SELECT id_proveedor, razon_social, ruc, telefono, email, direccion, activo
       FROM proveedor
      WHERE id_proveedor = ?
      LIMIT 1`,
    [id],
  );
  return rows[0] || null;
}

async function create(conn, data) {
  const [result] = await conn.query(
    `INSERT INTO proveedor
       (razon_social, ruc, telefono, email, direccion, activo)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      data.razon_social,
      data.ruc || null,
      data.telefono || null,
      data.email || null,
      data.direccion || null,
      data.activo !== false,
    ],
  );
  return result.insertId;
}

async function update(conn, id, fields) {
  const columns = ['razon_social', 'ruc', 'telefono', 'email', 'direccion', 'activo'];
  const sets = [];
  const values = [];
  for (const key of columns) {
    if (fields[key] !== undefined) {
      sets.push(`${key} = ?`);
      values.push(fields[key]);
    }
  }
  if (sets.length === 0) return;
  values.push(id);
  await conn.query(
    `UPDATE proveedor SET ${sets.join(', ')} WHERE id_proveedor = ?`,
    values,
  );
}

async function deactivate(conn, id) {
  await conn.query('UPDATE proveedor SET activo = FALSE WHERE id_proveedor = ?', [id]);
}

module.exports = { list, findById, create, update, deactivate };
