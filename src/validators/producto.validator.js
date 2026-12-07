'use strict';

const { z } = require('zod');
const { dateString } = require('./common.validator');

const stockInicialSchema = z.object({
  id_tienda: z.coerce.number().int().positive(),
  cantidad: z.coerce.number().positive(),
  codigo_lote: z.string().trim().min(1).max(50).optional().nullable(),
  fecha_vencimiento: dateString.optional().nullable(),
});

const productoBaseSchema = z.object({
  codigo: z.string().trim().min(1).max(50),
  codigo_barras: z.string().trim().max(50).optional().nullable(),
  nombre: z.string().trim().min(1).max(150),
  id_unidad: z.coerce.number().int().positive(),
  costo: z.coerce.number().min(0).optional().default(0),
  precio: z.coerce.number().min(0),
  stock_minimo: z.coerce.number().min(0).optional().default(0),
  imagen_url: z.string().trim().max(500).optional().nullable(),
  activo: z.boolean().optional(),
});

const createProductoSchema = productoBaseSchema.extend({
  stock_inicial: z.array(stockInicialSchema).min(1).optional(),
});

const updateProductoSchema = productoBaseSchema.partial();

const searchProductoQuerySchema = z.object({
  q: z.string().trim().optional().default(''),
  tienda_id: z.coerce.number().int().positive(),
});

module.exports = {
  createProductoSchema,
  updateProductoSchema,
  searchProductoQuerySchema,
};
