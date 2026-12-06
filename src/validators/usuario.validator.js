'use strict';

const { z } = require('zod');

const tiendasSchema = z.array(z.coerce.number().int().positive()).default([]);

const createUsuarioSchema = z.object({
  nombre: z.string().trim().min(1).max(100),
  email: z.string().trim().email('Email inválido').max(150),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
  id_rol: z.coerce.number().int().positive(),
  activo: z.boolean().optional(),
  tiendas: tiendasSchema.optional(),
});

const updateUsuarioSchema = z.object({
  nombre: z.string().trim().min(1).max(100).optional(),
  email: z.string().trim().email('Email inválido').max(150).optional(),
  password: z.string().min(6).optional(),
  id_rol: z.coerce.number().int().positive().optional(),
  activo: z.boolean().optional(),
  tiendas: z.array(z.coerce.number().int().positive()).optional(),
});

module.exports = { createUsuarioSchema, updateUsuarioSchema };
