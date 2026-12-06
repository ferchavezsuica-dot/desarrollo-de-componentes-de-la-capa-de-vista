'use strict';

const reporteRepository = require('../repositories/reporte.repository');
const stockRepository = require('../repositories/stock.repository');
const { assertStoreAccess } = require('../utils/access');
const { toNumber, round2 } = require('../utils/money');

async function reporteVentas(user, filters) {
  assertStoreAccess(user, filters.idTienda);
  const resumen = await reporteRepository.resumenVentas(filters);
  const porDia = await reporteRepository.ventasPorDia(filters);
  const porMedioPago = await reporteRepository.ventasPorMedioPago(filters);

  return {
    tienda_id: filters.idTienda,
    desde: filters.desde || null,
    hasta: filters.hasta || null,
    resumen: {
      cantidad_ventas: Number(resumen.cantidad_ventas || 0),
      total: round2(toNumber(resumen.total)),
    },
    por_dia: porDia.map((row) => ({
      dia: row.dia,
      cantidad_ventas: Number(row.cantidad_ventas),
      total: round2(toNumber(row.total)),
    })),
    por_medio_pago: porMedioPago.map((row) => ({
      medio_pago: row.medio_pago,
      cantidad_ventas: Number(row.cantidad_ventas),
      total: round2(toNumber(row.total)),
    })),
  };
}

async function reporteStockBajo(user, idTienda) {
  assertStoreAccess(user, idTienda);
  const rows = await stockRepository.stockBajo(idTienda);
  return rows.map((row) => ({
    ...row,
    cantidad: toNumber(row.cantidad),
    stock_minimo: toNumber(row.stock_minimo),
  }));
}

module.exports = { reporteVentas, reporteStockBajo };
