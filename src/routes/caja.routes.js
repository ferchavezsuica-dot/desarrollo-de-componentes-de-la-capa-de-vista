'use strict';

const express = require('express');
const controller = require('../controllers/caja.controller');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  abrirCajaSchema,
  cerrarCajaSchema,
  cajaQuerySchema,
} = require('../validators/caja.validator');

const router = express.Router();

router.use(authenticate);

router.get('/actual', validate(cajaQuerySchema, 'query'), controller.actual);

router.use(requireRole('ADMINISTRADOR'));

router.get('/', validate(cajaQuerySchema, 'query'), controller.list);
router.post('/abrir', validate(abrirCajaSchema), controller.abrir);
router.post('/cerrar', validate(cerrarCajaSchema), controller.cerrar);

module.exports = router;
