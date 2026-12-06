'use strict';

const { pool } = require('../db/pool');

async function list() {
  const [rows] = await pool.query(
    `SELECT id_unidad, nombre, abreviatura
       FROM unidad_medida
      ORDER BY id_unidad`,
  );
  return rows;
}

async function findById(id) {
  const [rows] = await pool.query(
    `SELECT id_unidad, nombre, abreviatura
       FROM unidad_medida
      WHERE id_unidad = ?
      LIMIT 1`,
    [id],
  );
  return rows[0] || null;
}

async function countProductos(id) {
  const [rows] = await pool.query(
    'SELECT COUNT(*) AS total FROM producto WHERE id_unidad = ?',
    [id],
  );
  return Number(rows[0].total);
}

async function create(conn, data) {
  const [result] = await conn.query(
    'INSERT INTO unidad_medida (nombre, abreviatura) VALUES (?, ?)',
    [data.nombre, data.abreviatura],
  );
  return result.insertId;
}

async function update(conn, id, fields) {
  const sets = [];
  const values = [];
  for (const key of ['nombre', 'abreviatura']) {
    if (fields[key] !== undefined) {
      sets.push(`${key} = ?`);
      values.push(fields[key]);
    }
  }
  if (sets.length === 0) return;
  values.push(id);
  await conn.query(
    `UPDATE unidad_medida SET ${sets.join(', ')} WHERE id_unidad = ?`,
    values,
  );
}

async function remove(conn, id) {
  await conn.query('DELETE FROM unidad_medida WHERE id_unidad = ?', [id]);
}

module.exports = { list, findById, countProductos, create, update, remove };
