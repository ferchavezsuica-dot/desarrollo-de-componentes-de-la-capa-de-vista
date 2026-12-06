'use strict';

const ventaService = require('../services/venta.service');
const { asyncHandler } = require('../utils/async-handler');

const create = asyncHandler(async (req, res) => {
  res.status(201).json(await ventaService.crearVenta(req.user, req.body));
});

const list = asyncHandler(async (req, res) => {
  const { tienda_id: idTienda, desde, hasta } = req.query;
  res.json(await ventaService.list(req.user, { idTienda, desde, hasta }));
});

const get = asyncHandler(async (req, res) => {
  res.json(await ventaService.getById(req.user, req.params.id));
});

const ticket = asyncHandler(async (req, res) => {
  res.json(await ventaService.getTicket(req.user, req.params.id));
});

const anular = asyncHandler(async (req, res) => {
  res.json(await ventaService.anularVenta(req.user, req.params.id));
});

module.exports = { create, list, get, ticket, anular };
