'use strict';

const { pool } = require('../db/pool');

async function listStock(idTienda) {
  const [rows] = await pool.query(
    `SELECT s.id_tienda, s.id_lote, s.id_producto, s.cantidad,
            p.codigo, p.nombre, p.stock_minimo, p.imagen_url,
            l.codigo_lote, l.fecha_vencimiento
       FROM v_stock_actual s
       JOIN producto p ON p.id_producto = s.id_producto
       JOIN lote l ON l.id_lote = s.id_lote
      WHERE s.id_tienda = ?
      ORDER BY p.nombre, l.fecha_vencimiento IS NULL, l.fecha_vencimiento`,
    [idTienda],
  );
  return rows;
}

async function kardex(filters) {
  const where = ['k.id_tienda = ?'];
  const values = [filters.idTienda];
  if (filters.idProducto) {
    where.push('k.id_producto = ?');
    values.push(filters.idProducto);
  }
  if (filters.desde) {
    where.push('DATE(k.fecha_hora) >= ?');
    values.push(filters.desde);
  }
  if (filters.hasta) {
    where.push('DATE(k.fecha_hora) <= ?');
    values.push(filters.hasta);
  }
  const [rows] = await pool.query(
    `SELECT k.id_movimiento, k.fecha_hora, k.origen, k.id_documento,
            k.id_tienda, k.id_lote, k.id_producto, k.tipo, k.cantidad,
            k.id_usuario, p.codigo, p.nombre, p.imagen_url, l.codigo_lote
       FROM v_kardex k
       JOIN producto p ON p.id_producto = k.id_producto
       JOIN lote l ON l.id_lote = k.id_lote
      WHERE ${where.join(' AND ')}
      ORDER BY k.fecha_hora DESC, k.id_movimiento DESC
      LIMIT 500`,
    values,
  );
  return rows;
}

async function stockBajo(idTienda) {
  const [rows] = await pool.query(
    `SELECT id_tienda, id_lote, id_producto, cantidad, nombre, stock_minimo
       FROM v_stock_bajo
      WHERE id_tienda = ?
      ORDER BY nombre`,
    [idTienda],
  );
  return rows;
}

async function createAjuste(conn, data) {
  const [result] = await conn.query(
    `INSERT INTO ajuste_stock (id_tienda, id_usuario, motivo, observacion)
     VALUES (?, ?, ?, ?)`,
    [data.id_tienda, data.id_usuario, data.motivo, data.observacion || null],
  );
  return result.insertId;
}

async function createDetalleAjuste(conn, data) {
  const [result] = await conn.query(
    `INSERT INTO detalle_ajuste (id_ajuste, id_lote, cantidad, tipo)
     VALUES (?, ?, ?, ?)`,
    [data.id_ajuste, data.id_lote, data.cantidad, data.tipo],
  );
  return result.insertId;
}

async function lockLotesByProducts(conn, productIds) {
  if (!productIds || productIds.length === 0) return [];
  const [rows] = await conn.query(
    `SELECT id_lote, id_producto, codigo_lote, fecha_vencimiento
       FROM lote
      WHERE id_producto IN (?)
      ORDER BY fecha_vencimiento IS NULL, fecha_vencimiento
      FOR UPDATE`,
    [productIds],
  );
  return rows;
}

async function lockLotesByIds(conn, lotIds) {
  if (!lotIds || lotIds.length === 0) return [];
  const [rows] = await conn.query(
    `SELECT id_lote, id_producto, codigo_lote, fecha_vencimiento
       FROM lote
      WHERE id_lote IN (?)
      ORDER BY fecha_vencimiento IS NULL, fecha_vencimiento
      FOR UPDATE`,
    [lotIds],
  );
  return rows;
}

async function stockByLots(conn, idTienda, lotIds) {
  if (!lotIds || lotIds.length === 0) return [];
  const [rows] = await conn.query(
    `SELECT id_tienda, id_lote, id_producto, cantidad
       FROM v_stock_actual
      WHERE id_tienda = ? AND id_lote IN (?)`,
    [idTienda, lotIds],
  );
  return rows;
}

async function findLoteById(conn, idLote) {
  const [rows] = await conn.query(
    'SELECT id_lote, id_producto, codigo_lote, fecha_vencimiento FROM lote WHERE id_lote = ? LIMIT 1',
    [idLote],
  );
  return rows[0] || null;
}

async function findLoteByProductoCodigo(conn, idProducto, codigoLote) {
  const [rows] = await conn.query(
    `SELECT id_lote, id_producto, codigo_lote, fecha_vencimiento
       FROM lote
      WHERE id_producto = ? AND codigo_lote = ?
      LIMIT 1
      FOR UPDATE`,
    [idProducto, codigoLote],
  );
  return rows[0] || null;
}

async function createLote(conn, data) {
  const [result] = await conn.query(
    `INSERT INTO lote (id_producto, codigo_lote, fecha_vencimiento)
     VALUES (?, ?, ?)`,
    [data.id_producto, data.codigo_lote, data.fecha_vencimiento || null],
  );
  return result.insertId;
}

module.exports = {
  listStock,
  kardex,
  stockBajo,
  createAjuste,
  createDetalleAjuste,
  lockLotesByProducts,
  lockLotesByIds,
  stockByLots,
  findLoteById,
  findLoteByProductoCodigo,
  createLote,
};
