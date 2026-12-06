'use strict';

const { z } = require('zod');
const { dateString } = require('./common.validator');

const stockQuerySchema = z.object({
  tienda_id: z.coerce.number().int().positive(),
});

const kardexQuerySchema = z.object({
  tienda_id: z.coerce.number().int().positive(),
  id_producto: z.coerce.number().int().positive().optional(),
  desde: dateString.optional(),
  hasta: dateString.optional(),
});

const ajusteItemSchema = z.object({
  id_lote: z.coerce.number().int().positive(),
  cantidad: z.coerce.number().positive(),
  tipo: z.enum(['ENTRADA', 'SALIDA']),
});

const createAjusteSchema = z.object({
  tienda_id: z.coerce.number().int().positive(),
  motivo: z.enum(['MERMA', 'VENCIMIENTO', 'PERDIDA', 'CORRECCION']),
  observacion: z.string().trim().max(255).optional(),
  items: z.array(ajusteItemSchema).min(1),
});

module.exports = { stockQuerySchema, kardexQuerySchema, createAjusteSchema };
