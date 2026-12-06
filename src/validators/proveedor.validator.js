'use strict';

const { z } = require('zod');

const createProveedorSchema = z.object({
  razon_social: z.string().trim().min(1).max(150),
  ruc: z.string().trim().length(11).optional().nullable(),
  telefono: z.string().trim().max(20).optional().nullable(),
  email: z.string().trim().email('Email inválido').max(150).optional().nullable(),
  direccion: z.string().trim().max(200).optional().nullable(),
  activo: z.boolean().optional(),
});

const updateProveedorSchema = createProveedorSchema.partial();

module.exports = { createProveedorSchema, updateProveedorSchema };
