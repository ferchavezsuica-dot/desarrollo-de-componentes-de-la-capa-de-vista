'use strict';

const { pool } = require('../db/pool');

async function insertVenta(conn, data) {
  const [result] = await conn.query(
    `INSERT INTO venta
       (id_tienda, id_usuario, id_medio_pago, id_caja_sesion,
        monto_recibido, numero_comprobante, estado)
     VALUES (?, ?, ?, ?, ?, ?, 'CONFIRMADA')`,
    [
      data.id_tienda,
      data.id_usuario,
      data.id_medio_pago,
      data.id_caja_sesion || null,
      data.monto_recibido,
      data.numero_comprobante,
    ],
  );
  return result.insertId;
}

async function insertDetalle(conn, data) {
  await conn.query(
    `INSERT INTO detalle_venta (id_venta, id_lote, cantidad, precio_unitario)
     VALUES (?, ?, ?, ?)`,
    [data.id_venta, data.id_lote, data.cantidad, data.precio_unitario],
  );
}

async function findById(id) {
  const [ventas] = await pool.query(
    `SELECT v.id_venta, v.id_tienda, v.id_usuario, v.id_medio_pago,
            v.id_caja_sesion, v.fecha_hora, v.monto_recibido,
            v.numero_comprobante, v.estado,
            mp.nombre AS medio_pago,
            t.nombre AS tienda,
            u.nombre AS usuario,
            COALESCE(
              (SELECT SUM(dv.cantidad * dv.precio_unitario)
                 FROM detalle_venta dv
                WHERE dv.id_venta = v.id_venta),
              0
            ) AS total
       FROM venta v
       JOIN medio_pago mp ON mp.id_medio_pago = v.id_medio_pago
       JOIN tienda t ON t.id_tienda = v.id_tienda
       JOIN usuario u ON u.id_usuario = v.id_usuario
      WHERE v.id_venta = ?
      LIMIT 1`,
    [id],
  );
  const venta = ventas[0];
  if (!venta) return null;

  const [detalle] = await pool.query(
    `SELECT dv.id_detalle_venta, dv.id_lote, dv.cantidad, dv.precio_unitario,
            (dv.cantidad * dv.precio_unitario) AS subtotal,
            l.codigo_lote, l.id_producto, p.codigo, p.nombre
       FROM detalle_venta dv
       JOIN lote l ON l.id_lote = dv.id_lote
       JOIN producto p ON p.id_producto = l.id_producto
      WHERE dv.id_venta = ?
      ORDER BY dv.id_detalle_venta`,
    [id],
  );

  return { ...venta, detalle };
}

async function list(filters) {
  const where = ['v.id_tienda = ?'];
  const values = [filters.idTienda];
  if (filters.desde) {
    where.push('DATE(v.fecha_hora) >= ?');
    values.push(filters.desde);
  }
  if (filters.hasta) {
    where.push('DATE(v.fecha_hora) <= ?');
    values.push(filters.hasta);
  }
  const [rows] = await pool.query(
    `SELECT v.id_venta, v.fecha_hora, v.numero_comprobante, v.estado,
            v.monto_recibido, v.id_tienda, v.id_usuario,
            t.nombre AS tienda, u.nombre AS usuario,
            mp.nombre AS medio_pago,
            COALESCE(
              (SELECT SUM(dv.cantidad * dv.precio_unitario)
                 FROM detalle_venta dv
                WHERE dv.id_venta = v.id_venta),
              0
            ) AS total
       FROM venta v
       JOIN tienda t ON t.id_tienda = v.id_tienda
       JOIN usuario u ON u.id_usuario = v.id_usuario
       JOIN medio_pago mp ON mp.id_medio_pago = v.id_medio_pago
      WHERE ${where.join(' AND ')}
      ORDER BY v.fecha_hora DESC
      LIMIT 200`,
    values,
  );
  return rows;
}

module.exports = { insertVenta, insertDetalle, findById, list };
