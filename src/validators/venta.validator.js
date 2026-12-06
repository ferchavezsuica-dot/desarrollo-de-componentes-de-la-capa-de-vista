'use strict';

const { z } = require('zod');
const { dateString } = require('./common.validator');

const ventaItemSchema = z.object({
  id_producto: z.coerce.number().int().positive(),
  cantidad: z.coerce.number().positive(),
});

const createVentaSchema = z.object({
  tienda_id: z.coerce.number().int().positive(),
  medio_pago: z.string().trim().default('EFECTIVO'),
  monto_recibido: z.coerce.number().min(0).optional().default(0),
  id_caja_sesion: z.coerce.number().int().positive().optional(),
  items: z.array(ventaItemSchema).min(1, 'La venta debe tener al menos un producto'),
});

const ventaListQuerySchema = z.object({
  tienda_id: z.coerce.number().int().positive(),
  desde: dateString.optional(),
  hasta: dateString.optional(),
});

module.exports = { createVentaSchema, ventaListQuerySchema };
