'use strict';

const { pool } = require('../db/pool');

function buildVentasWhere(filters) {
  const where = ["v.estado = 'CONFIRMADA'", 'v.id_tienda = ?'];
  const values = [filters.idTienda];
  if (filters.desde) {
    where.push('DATE(v.fecha_hora) >= ?');
    values.push(filters.desde);
  }
  if (filters.hasta) {
    where.push('DATE(v.fecha_hora) <= ?');
    values.push(filters.hasta);
  }
  return { clause: where.join(' AND '), values };
}

async function resumenVentas(filters) {
  const { clause, values } = buildVentasWhere(filters);
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS cantidad_ventas,
            COALESCE(SUM(vt.total), 0) AS total
       FROM venta v
       LEFT JOIN v_venta_total vt ON vt.id_venta = v.id_venta
      WHERE ${clause}`,
    values,
  );
  return rows[0];
}

async function ventasPorDia(filters) {
  const { clause, values } = buildVentasWhere(filters);
  const [rows] = await pool.query(
    `SELECT DATE(v.fecha_hora) AS dia,
            COUNT(*) AS cantidad_ventas,
            COALESCE(SUM(vt.total), 0) AS total
       FROM venta v
       LEFT JOIN v_venta_total vt ON vt.id_venta = v.id_venta
      WHERE ${clause}
      GROUP BY DATE(v.fecha_hora)
      ORDER BY dia`,
    values,
  );
  return rows;
}

async function ventasPorMedioPago(filters) {
  const { clause, values } = buildVentasWhere(filters);
  const [rows] = await pool.query(
    `SELECT mp.nombre AS medio_pago,
            COUNT(*) AS cantidad_ventas,
            COALESCE(SUM(vt.total), 0) AS total
       FROM venta v
       JOIN medio_pago mp ON mp.id_medio_pago = v.id_medio_pago
       LEFT JOIN v_venta_total vt ON vt.id_venta = v.id_venta
      WHERE ${clause}
      GROUP BY mp.nombre
      ORDER BY total DESC`,
    values,
  );
  return rows;
}

module.exports = { resumenVentas, ventasPorDia, ventasPorMedioPago };
