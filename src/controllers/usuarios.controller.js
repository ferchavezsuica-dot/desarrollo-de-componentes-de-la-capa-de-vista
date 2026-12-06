'use strict';

const usuarioService = require('../services/usuario.service');
const { asyncHandler } = require('../utils/async-handler');

const list = asyncHandler(async (_req, res) => {
  res.json(await usuarioService.list());
});

const get = asyncHandler(async (req, res) => {
  res.json(await usuarioService.getById(req.params.id));
});

const create = asyncHandler(async (req, res) => {
  res.status(201).json(await usuarioService.create(req.body));
});

const update = asyncHandler(async (req, res) => {
  res.json(await usuarioService.update(req.params.id, req.body));
});

const remove = asyncHandler(async (req, res) => {
  res.json(await usuarioService.deactivate(req.params.id));
});

module.exports = { list, get, create, update, remove };
