'use strict';

const { pool } = require('../db/pool');

async function createPedido(conn, data) {
  const [result] = await conn.query(
    `INSERT INTO pedido_compra
       (id_proveedor, id_tienda, id_usuario, estado, observacion)
     VALUES (?, ?, ?, 'BORRADOR', ?)`,
    [data.id_proveedor, data.id_tienda, data.id_usuario, data.observacion || null],
  );
  return result.insertId;
}

async function createDetalle(conn, data) {
  await conn.query(
    `INSERT INTO detalle_pedido_compra
       (id_pedido, id_producto, cantidad, costo_unitario_estimado)
     VALUES (?, ?, ?, ?)`,
    [data.id_pedido, data.id_producto, data.cantidad, data.costo_unitario_estimado],
  );
}

async function list(filters) {
  const where = [];
  const values = [];
  if (filters.idTienda) {
    where.push('p.id_tienda = ?');
    values.push(filters.idTienda);
  }
  if (filters.idProveedor) {
    where.push('p.id_proveedor = ?');
    values.push(filters.idProveedor);
  }
  if (filters.estado) {
    where.push('p.estado = ?');
    values.push(filters.estado);
  }
  if (filters.desde) {
    where.push('DATE(p.fecha_hora) >= ?');
    values.push(filters.desde);
  }
  if (filters.hasta) {
    where.push('DATE(p.fecha_hora) <= ?');
    values.push(filters.hasta);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT p.id_pedido, p.id_proveedor, p.id_tienda, p.id_usuario,
            p.fecha_hora, p.estado, p.observacion,
            pr.razon_social AS proveedor,
            t.nombre AS tienda,
            u.nombre AS usuario,
            COALESCE(vpt.total_estimado, 0) AS total_estimado
       FROM pedido_compra p
       JOIN proveedor pr ON pr.id_proveedor = p.id_proveedor
       JOIN tienda t ON t.id_tienda = p.id_tienda
       JOIN usuario u ON u.id_usuario = p.id_usuario
       LEFT JOIN v_pedido_total vpt ON vpt.id_pedido = p.id_pedido
      ${clause}
      ORDER BY p.fecha_hora DESC
      LIMIT 200`,
    values,
  );
  return rows;
}

async function findById(id) {
  const [pedidos] = await pool.query(
    `SELECT p.id_pedido, p.id_proveedor, p.id_tienda, p.id_usuario,
            p.fecha_hora, p.estado, p.observacion,
            pr.razon_social AS proveedor,
            t.nombre AS tienda,
            u.nombre AS usuario,
            COALESCE(vpt.total_estimado, 0) AS total_estimado
       FROM pedido_compra p
       JOIN proveedor pr ON pr.id_proveedor = p.id_proveedor
       JOIN tienda t ON t.id_tienda = p.id_tienda
       JOIN usuario u ON u.id_usuario = p.id_usuario
       LEFT JOIN v_pedido_total vpt ON vpt.id_pedido = p.id_pedido
      WHERE p.id_pedido = ?
      LIMIT 1`,
    [id],
  );
  const pedido = pedidos[0];
  if (!pedido) return null;

  const [detalle] = await pool.query(
    `SELECT dpc.id_detalle_pedido, dpc.id_producto, dpc.cantidad,
            dpc.costo_unitario_estimado,
            (dpc.cantidad * dpc.costo_unitario_estimado) AS subtotal_estimado,
            p.codigo, p.nombre
       FROM detalle_pedido_compra dpc
       JOIN producto p ON p.id_producto = dpc.id_producto
      WHERE dpc.id_pedido = ?
      ORDER BY dpc.id_detalle_pedido`,
    [id],
  );

  return { ...pedido, detalle };
}

async function updateEstado(conn, id, estado) {
  await conn.query('UPDATE pedido_compra SET estado = ? WHERE id_pedido = ?', [
    estado,
    id,
  ]);
}

module.exports = { createPedido, createDetalle, list, findById, updateEstado };
