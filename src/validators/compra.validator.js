'use strict';

const { z } = require('zod');
const { dateString } = require('./common.validator');

const compraItemSchema = z.object({
  id_producto: z.coerce.number().int().positive(),
  cantidad: z.coerce.number().positive(),
  costo_unitario: z.coerce.number().min(0),
  codigo_lote: z.string().trim().min(1).max(50),
  fecha_vencimiento: dateString.optional().nullable(),
});

const createCompraSchema = z.object({
  id_proveedor: z.coerce.number().int().positive(),
  tienda_id: z.coerce.number().int().positive(),
  id_pedido: z.coerce.number().int().positive().optional(),
  items: z.array(compraItemSchema).min(1, 'La compra debe tener al menos un producto'),
});

const compraListQuerySchema = z.object({
  tienda_id: z.coerce.number().int().positive().optional(),
  id_proveedor: z.coerce.number().int().positive().optional(),
  desde: dateString.optional(),
  hasta: dateString.optional(),
});

module.exports = { createCompraSchema, compraListQuerySchema };
