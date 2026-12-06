'use strict';

const productoService = require('../services/producto.service');
const { asyncHandler } = require('../utils/async-handler');

const list = asyncHandler(async (req, res) => {
  res.json(await productoService.list(req.user));
});

const get = asyncHandler(async (req, res) => {
  res.json(await productoService.getById(req.params.id, req.user));
});

const create = asyncHandler(async (req, res) => {
  res.status(201).json(await productoService.create(req.body, req.user));
});

const update = asyncHandler(async (req, res) => {
  res.json(await productoService.update(req.params.id, req.body, req.user));
});

const remove = asyncHandler(async (req, res) => {
  res.json(await productoService.remove(req.params.id));
});

const search = asyncHandler(async (req, res) => {
  const { q, tienda_id: idTienda } = req.query;
  res.json(await productoService.search(q, idTienda, req.user));
});

module.exports = { list, get, create, update, remove, search };
