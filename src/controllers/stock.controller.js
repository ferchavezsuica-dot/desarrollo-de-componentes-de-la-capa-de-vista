'use strict';

const stockService = require('../services/stock.service');
const { asyncHandler } = require('../utils/async-handler');

const list = asyncHandler(async (req, res) => {
  res.json(await stockService.listStock(req.user, req.query.tienda_id));
});

const kardex = asyncHandler(async (req, res) => {
  const { tienda_id: idTienda, id_producto: idProducto, desde, hasta } = req.query;
  res.json(await stockService.kardex(req.user, { idTienda, idProducto, desde, hasta }));
});

const crearAjuste = asyncHandler(async (req, res) => {
  res.status(201).json(await stockService.crearAjuste(req.user, req.body));
});

module.exports = { list, kardex, crearAjuste };
