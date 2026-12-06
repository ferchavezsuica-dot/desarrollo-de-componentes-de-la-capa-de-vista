'use strict';

const cajaService = require('../services/caja.service');
const { asyncHandler } = require('../utils/async-handler');

const list = asyncHandler(async (req, res) => {
  res.json(await cajaService.list(req.user, req.query.tienda_id));
});

const actual = asyncHandler(async (req, res) => {
  res.json(await cajaService.actual(req.user, req.query.tienda_id));
});

const abrir = asyncHandler(async (req, res) => {
  res.status(201).json(await cajaService.abrir(req.user, req.body));
});

const cerrar = asyncHandler(async (req, res) => {
  res.json(await cajaService.cerrar(req.user, req.body));
});

module.exports = { list, actual, abrir, cerrar };
