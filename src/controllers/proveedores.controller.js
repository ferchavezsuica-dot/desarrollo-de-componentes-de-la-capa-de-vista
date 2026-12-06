'use strict';

const proveedorService = require('../services/proveedor.service');
const { asyncHandler } = require('../utils/async-handler');

const list = asyncHandler(async (_req, res) => {
  res.json(await proveedorService.list());
});

const get = asyncHandler(async (req, res) => {
  res.json(await proveedorService.getById(req.params.id));
});

const create = asyncHandler(async (req, res) => {
  res.status(201).json(await proveedorService.create(req.body));
});

const update = asyncHandler(async (req, res) => {
  res.json(await proveedorService.update(req.params.id, req.body));
});

const remove = asyncHandler(async (req, res) => {
  res.json(await proveedorService.deactivate(req.params.id));
});

module.exports = { list, get, create, update, remove };
