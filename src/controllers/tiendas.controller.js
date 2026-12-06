'use strict';

const tiendaService = require('../services/tienda.service');
const { asyncHandler } = require('../utils/async-handler');

const list = asyncHandler(async (_req, res) => {
  res.json(await tiendaService.list());
});

const get = asyncHandler(async (req, res) => {
  res.json(await tiendaService.getById(req.params.id));
});

const create = asyncHandler(async (req, res) => {
  res.status(201).json(await tiendaService.create(req.body));
});

const update = asyncHandler(async (req, res) => {
  res.json(await tiendaService.update(req.params.id, req.body));
});

const remove = asyncHandler(async (req, res) => {
  res.json(await tiendaService.deactivate(req.params.id));
});

module.exports = { list, get, create, update, remove };
