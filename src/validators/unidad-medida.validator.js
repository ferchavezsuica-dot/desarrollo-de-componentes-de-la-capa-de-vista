'use strict';

const { z } = require('zod');

const createUnidadSchema = z.object({
  nombre: z.string().trim().min(1).max(30),
  abreviatura: z.string().trim().min(1).max(10),
});

const updateUnidadSchema = createUnidadSchema.partial();

module.exports = { createUnidadSchema, updateUnidadSchema };
