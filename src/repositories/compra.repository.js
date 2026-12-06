'use strict';

const { pool } = require('../db/pool');

async function createCompra(conn, data) {
  const [result] = await conn.query(
    `INSERT INTO compra
       (id_proveedor, id_tienda, id_usuario, id_pedido, estado)
     VALUES (?, ?, ?, ?, 'REGISTRADA')`,
    [data.id_proveedor, data.id_tienda, data.id_usuario, data.id_pedido || null],
  );
  return result.insertId;
}

async function createDetalle(conn, data) {
  await conn.query(
    `INSERT INTO detalle_compra (id_compra, id_lote, cantidad, costo_unitario)
     VALUES (?, ?, ?, ?)`,
    [data.id_compra, data.id_lote, data.cantidad, data.costo_unitario],
  );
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

async function findPedidoForUpdate(conn, idPedido) {
  const [rows] = await conn.query(
    `SELECT id_pedido, id_proveedor, id_tienda, estado
       FROM pedido_compra
      WHERE id_pedido = ?
      LIMIT 1
      FOR UPDATE`,
    [idPedido],
  );
  return rows[0] || null;
}

async function updatePedidoEstado(conn, idPedido, estado) {
  await conn.query('UPDATE pedido_compra SET estado = ? WHERE id_pedido = ?', [
    estado,
    idPedido,
  ]);
}

async function list(filters) {
  const where = [];
  const values = [];
  if (filters.idTienda) {
    where.push('c.id_tienda = ?');
    values.push(filters.idTienda);
  }
  if (filters.idProveedor) {
    where.push('c.id_proveedor = ?');
    values.push(filters.idProveedor);
  }
  if (filters.desde) {
    where.push('DATE(c.fecha_hora) >= ?');
    values.push(filters.desde);
  }
  if (filters.hasta) {
    where.push('DATE(c.fecha_hora) <= ?');
    values.push(filters.hasta);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT c.id_compra, c.id_proveedor, c.id_tienda, c.id_usuario, c.id_pedido,
            c.fecha_hora, c.estado,
            pr.razon_social AS proveedor,
            t.nombre AS tienda,
            u.nombre AS usuario,
            COALESCE(vct.total, 0) AS total
       FROM compra c
       JOIN proveedor pr ON pr.id_proveedor = c.id_proveedor
       JOIN tienda t ON t.id_tienda = c.id_tienda
       JOIN usuario u ON u.id_usuario = c.id_usuario
       LEFT JOIN v_compra_total vct ON vct.id_compra = c.id_compra
      ${clause}
      ORDER BY c.fecha_hora DESC
      LIMIT 200`,
    values,
  );
  return rows;
}

async function findById(id) {
  const [compras] = await pool.query(
    `SELECT c.id_compra, c.id_proveedor, c.id_tienda, c.id_usuario, c.id_pedido,
            c.fecha_hora, c.estado,
            pr.razon_social AS proveedor,
            t.nombre AS tienda,
            u.nombre AS usuario,
            COALESCE(vct.total, 0) AS total
       FROM compra c
       JOIN proveedor pr ON pr.id_proveedor = c.id_proveedor
       JOIN tienda t ON t.id_tienda = c.id_tienda
       JOIN usuario u ON u.id_usuario = c.id_usuario
       LEFT JOIN v_compra_total vct ON vct.id_compra = c.id_compra
      WHERE c.id_compra = ?
      LIMIT 1`,
    [id],
  );
  const compra = compras[0];
  if (!compra) return null;

  const [detalle] = await pool.query(
    `SELECT dc.id_detalle_compra, dc.id_lote, dc.cantidad, dc.costo_unitario,
            (dc.cantidad * dc.costo_unitario) AS subtotal,
            l.codigo_lote, l.fecha_vencimiento, l.id_producto,
            p.codigo, p.nombre
       FROM detalle_compra dc
       JOIN lote l ON l.id_lote = dc.id_lote
       JOIN producto p ON p.id_producto = l.id_producto
      WHERE dc.id_compra = ?
      ORDER BY dc.id_detalle_compra`,
    [id],
  );

  return { ...compra, detalle };
}

module.exports = {
  createCompra,
  createDetalle,
  findLoteByProductoCodigo,
  createLote,
  findPedidoForUpdate,
  updatePedidoEstado,
  list,
  findById,
};
