'use strict';

const compraService = require('../services/compra.service');
const { asyncHandler } = require('../utils/async-handler');

const list = asyncHandler(async (req, res) => {
  const { tienda_id: idTienda, id_proveedor: idProveedor, desde, hasta } = req.query;
  res.json(await compraService.list(req.user, { idTienda, idProveedor, desde, hasta }));
});

const get = asyncHandler(async (req, res) => {
  res.json(await compraService.getById(req.params.id));
});

const create = asyncHandler(async (req, res) => {
  res.status(201).json(await compraService.create(req.user, req.body));
});

module.exports = { list, get, create };
