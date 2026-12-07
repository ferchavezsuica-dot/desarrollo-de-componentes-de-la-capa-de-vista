'use strict';

const { pool } = require('../db/pool');

const BASE_SELECT = `
  SELECT p.id_producto, p.codigo, p.codigo_barras, p.nombre, p.id_unidad,
         p.costo, p.precio, p.stock_minimo, p.imagen_url,
         p.activo, p.created_at, p.updated_at,
         u.nombre AS unidad, u.abreviatura AS unidad_abreviatura,
         COALESCE((
           SELECT GROUP_CONCAT(DISTINCT t.nombre ORDER BY t.nombre SEPARATOR ', ')
             FROM v_stock_actual s
             JOIN tienda t ON t.id_tienda = s.id_tienda
            WHERE s.id_producto = p.id_producto AND s.cantidad > 0
         ), '') AS tiendas
    FROM producto p
    JOIN unidad_medida u ON u.id_unidad = p.id_unidad
`;

async function list() {
  const [rows] = await pool.query(`${BASE_SELECT} ORDER BY p.nombre`);
  return rows;
}

async function findById(id) {
  const [rows] = await pool.query(`${BASE_SELECT} WHERE p.id_producto = ? LIMIT 1`, [id]);
  return rows[0] || null;
}

async function findByIds(conn, ids) {
  if (!ids || ids.length === 0) return [];
  const [rows] = await conn.query(
    `${BASE_SELECT} WHERE p.id_producto IN (?) AND p.activo = TRUE`,
    [ids],
  );
  return rows;
}

async function create(conn, data) {
  const [result] = await conn.query(
    `INSERT INTO producto
       (codigo, codigo_barras, nombre, id_unidad, costo, precio, stock_minimo,
        imagen_url, activo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.codigo,
      data.codigo_barras || null,
      data.nombre,
      data.id_unidad,
      data.costo ?? 0,
      data.precio,
      data.stock_minimo ?? 0,
      data.imagen_url || null,
      data.activo !== false,
    ],
  );
  return result.insertId;
}

async function update(conn, id, fields) {
  const columns = {
    codigo: 'codigo',
    codigo_barras: 'codigo_barras',
    nombre: 'nombre',
    id_unidad: 'id_unidad',
    costo: 'costo',
    precio: 'precio',
    stock_minimo: 'stock_minimo',
    imagen_url: 'imagen_url',
    activo: 'activo',
  };
  const sets = [];
  const values = [];
  for (const [key, column] of Object.entries(columns)) {
    if (fields[key] !== undefined) {
      sets.push(`${column} = ?`);
      values.push(fields[key]);
    }
  }
  if (sets.length === 0) return;
  values.push(id);
  await conn.query(
    `UPDATE producto SET ${sets.join(', ')} WHERE id_producto = ?`,
    values,
  );
}

async function deactivate(conn, id) {
  await conn.query('UPDATE producto SET activo = FALSE WHERE id_producto = ?', [id]);
}

async function search(q, idTienda) {
  const term = `%${q || ''}%`;
  const [rows] = await pool.query(
    `SELECT p.id_producto, p.codigo, p.codigo_barras, p.nombre, p.id_unidad,
            p.costo, p.precio, p.stock_minimo, p.imagen_url, p.activo,
            u.nombre AS unidad, u.abreviatura AS unidad_abreviatura,
            s.id_lote, s.cantidad AS cantidad_lote,
            l.codigo_lote, l.fecha_vencimiento
       FROM producto p
       JOIN unidad_medida u ON u.id_unidad = p.id_unidad
       LEFT JOIN v_stock_actual s
              ON s.id_producto = p.id_producto AND s.id_tienda = ?
       LEFT JOIN lote l ON l.id_lote = s.id_lote
      WHERE p.activo = TRUE
        AND (p.codigo LIKE ? OR p.codigo_barras LIKE ? OR p.nombre LIKE ?)
      ORDER BY p.nombre, l.fecha_vencimiento IS NULL, l.fecha_vencimiento
      LIMIT 100`,
    [idTienda, term, term, term],
  );
  return rows;
}

module.exports = { list, findById, findByIds, create, update, deactivate, search };
