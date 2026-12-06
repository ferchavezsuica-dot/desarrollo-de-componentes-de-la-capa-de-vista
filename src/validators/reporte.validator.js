'use strict';

const { z } = require('zod');
const { dateString } = require('./common.validator');

const reporteVentasQuerySchema = z.object({
  tienda_id: z.coerce.number().int().positive(),
  desde: dateString.optional(),
  hasta: dateString.optional(),
});

const reporteStockBajoQuerySchema = z.object({
  tienda_id: z.coerce.number().int().positive(),
});

module.exports = { reporteVentasQuerySchema, reporteStockBajoQuerySchema };
