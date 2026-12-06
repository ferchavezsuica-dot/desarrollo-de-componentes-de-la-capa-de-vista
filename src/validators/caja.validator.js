'use strict';

const { z } = require('zod');

const abrirCajaSchema = z.object({
  tienda_id: z.coerce.number().int().positive(),
  monto_inicial: z.coerce.number().min(0).default(0),
});

const cerrarCajaSchema = z.object({
  id_caja_sesion: z.coerce.number().int().positive(),
  monto_final: z.coerce.number().min(0),
});

const cajaQuerySchema = z.object({
  tienda_id: z.coerce.number().int().positive(),
});

module.exports = { abrirCajaSchema, cerrarCajaSchema, cajaQuerySchema };
