'use strict';

const reporteService = require('../services/reporte.service');
const { asyncHandler } = require('../utils/async-handler');

const ventas = asyncHandler(async (req, res) => {
  const { tienda_id: idTienda, desde, hasta } = req.query;
  res.json(await reporteService.reporteVentas(req.user, { idTienda, desde, hasta }));
});

const stockBajo = asyncHandler(async (req, res) => {
  res.json(await reporteService.reporteStockBajo(req.user, req.query.tienda_id));
});

module.exports = { ventas, stockBajo };
