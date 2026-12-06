'use strict';

const { pool } = require('../db/pool');

async function list() {
  const [rows] = await pool.query(
    'SELECT id_medio_pago, nombre, activo FROM medio_pago ORDER BY id_medio_pago',
  );
  return rows;
}

async function findByName(nombre) {
  const [rows] = await pool.query(
    'SELECT id_medio_pago, nombre, activo FROM medio_pago WHERE nombre = ? LIMIT 1',
    [nombre],
  );
  return rows[0] || null;
}

module.exports = { list, findByName };
