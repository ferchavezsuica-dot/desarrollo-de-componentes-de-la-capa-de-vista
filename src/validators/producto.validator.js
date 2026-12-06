'use strict';

const { z } = require('zod');

const createProductoSchema = z.object({
  codigo: z.string().trim().min(1).max(50),
  codigo_barras: z.string().trim().max(50).optional().nullable(),
  nombre: z.string().trim().min(1).max(150),
  id_unidad: z.coerce.number().int().positive(),
  costo: z.coerce.number().min(0).optional().default(0),
  precio: z.coerce.number().min(0),
  stock_minimo: z.coerce.number().min(0).optional().default(0),
  activo: z.boolean().optional(),
});

const updateProductoSchema = createProductoSchema.partial();

const searchProductoQuerySchema = z.object({
  q: z.string().trim().optional().default(''),
  tienda_id: z.coerce.number().int().positive(),
});

module.exports = {
  createProductoSchema,
  updateProductoSchema,
  searchProductoQuerySchema,
};
