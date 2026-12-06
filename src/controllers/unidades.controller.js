'use strict';

const unidadService = require('../services/unidad-medida.service');
const { asyncHandler } = require('../utils/async-handler');

const list = asyncHandler(async (_req, res) => {
  res.json(await unidadService.list());
});

const get = asyncHandler(async (req, res) => {
  res.json(await unidadService.getById(req.params.id));
});

const create = asyncHandler(async (req, res) => {
  res.status(201).json(await unidadService.create(req.body));
});

const update = asyncHandler(async (req, res) => {
  res.json(await unidadService.update(req.params.id, req.body));
});

const remove = asyncHandler(async (req, res) => {
  res.json(await unidadService.remove(req.params.id));
});

module.exports = { list, get, create, update, remove };
