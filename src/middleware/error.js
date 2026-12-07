'use strict';

const { ZodError } = require('zod');
const { HttpError } = require('../utils/http-error');
const { config } = require('../config/env');

function notFound(_req, _res, next) {
  next(new HttpError(404, 'Ruta no encontrada'));
}

function errorHandler(error, _req, res, _next) {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }

  if (error instanceof ZodError) {
    return res.status(400).json({ error: error.issues.map((i) => i.message).join('; ') });
  }

  if (error.name === 'MulterError') {
    const message =
      error.code === 'LIMIT_FILE_SIZE'
        ? 'La imagen supera el límite de 2 MB'
        : 'No se pudo subir la imagen';
    return res.status(400).json({ error: message });
  }

  switch (error.code) {
    case 'ER_DUP_ENTRY':
      return res.status(409).json({ error: 'El registro ya existe (valor duplicado)' });
    case 'ER_NO_REFERENCED_ROW_2':
    case 'ER_NO_REFERENCED_ROW':
      return res.status(400).json({ error: 'Referencia inexistente o no autorizada' });
    case 'ER_ROW_IS_REFERENCED_2':
    case 'ER_ROW_IS_REFERENCED':
      return res
        .status(409)
        .json({ error: 'El registro está en uso y no puede eliminarse' });
    case 'ECONNREFUSED':
      return res.status(503).json({ error: 'Base de datos no disponible' });
    default:
      break;
  }

  if (!config.isProduction) {
    console.error('[error]', error);
  }
  return res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = { notFound, errorHandler };
