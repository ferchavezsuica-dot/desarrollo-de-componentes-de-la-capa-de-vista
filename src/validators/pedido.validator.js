'use strict';

const { z } = require('zod');
const { dateString } = require('./common.validator');

const pedidoItemSchema = z.object({
  id_producto: z.coerce.number().int().positive(),
  cantidad: z.coerce.number().positive(),
  costo_unitario_estimado: z.coerce.number().min(0).default(0),
});

const createPedidoSchema = z.object({
  id_proveedor: z.coerce.number().int().positive(),
  tienda_id: z.coerce.number().int().positive(),
  observacion: z.string().trim().max(255).optional(),
  items: z.array(pedidoItemSchema).min(1, 'El pedido debe tener al menos un producto'),
});

const updatePedidoEstadoSchema = z.object({
  estado: z.enum(['ENVIADO', 'CANCELADO']),
});

const pedidoListQuerySchema = z.object({
  tienda_id: z.coerce.number().int().positive().optional(),
  id_proveedor: z.coerce.number().int().positive().optional(),
  estado: z.enum(['BORRADOR', 'ENVIADO', 'RECIBIDO', 'CANCELADO']).optional(),
  desde: dateString.optional(),
  hasta: dateString.optional(),
});

module.exports = {
  createPedidoSchema,
  updatePedidoEstadoSchema,
  pedidoListQuerySchema,
};
