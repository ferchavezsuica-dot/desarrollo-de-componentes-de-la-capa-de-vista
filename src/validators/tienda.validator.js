'use strict';

const { z } = require('zod');

const createTiendaSchema = z.object({
  nombre: z.string().trim().min(1).max(100),
  direccion: z.string().trim().max(200).optional().nullable(),
  telefono: z.string().trim().max(20).optional().nullable(),
  activo: z.boolean().optional(),
});

const updateTiendaSchema = createTiendaSchema.partial();

module.exports = { createTiendaSchema, updateTiendaSchema };
