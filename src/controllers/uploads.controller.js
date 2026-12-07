'use strict';

const { asyncHandler } = require('../utils/async-handler');
const { badRequest } = require('../utils/http-error');

const uploadProducto = asyncHandler(async (req, res) => {
  if (!req.file) throw badRequest('Selecciona una imagen');
  res.status(201).json({ url: `/uploads/productos/${req.file.filename}` });
});

module.exports = { uploadProducto };
