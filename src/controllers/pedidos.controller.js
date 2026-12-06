'use strict';

const pedidoService = require('../services/pedido.service');
const { asyncHandler } = require('../utils/async-handler');

const list = asyncHandler(async (req, res) => {
  const {
    tienda_id: idTienda,
    id_proveedor: idProveedor,
    estado,
    desde,
    hasta,
  } = req.query;
  res.json(
    await pedidoService.list(req.user, { idTienda, idProveedor, estado, desde, hasta }),
  );
});

const get = asyncHandler(async (req, res) => {
  res.json(await pedidoService.getById(req.params.id));
});

const create = asyncHandler(async (req, res) => {
  res.status(201).json(await pedidoService.create(req.user, req.body));
});

const updateEstado = asyncHandler(async (req, res) => {
  res.json(await pedidoService.cambiarEstado(req.user, req.params.id, req.body.estado));
});

module.exports = { list, get, create, updateEstado };
