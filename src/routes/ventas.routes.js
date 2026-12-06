'use strict';

const express = require('express');
const controller = require('../controllers/ventas.controller');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { idParamSchema } = require('../validators/common.validator');
const {
  createVentaSchema,
  ventaListQuerySchema,
} = require('../validators/venta.validator');

const router = express.Router();

router.use(authenticate);

router.post('/', validate(createVentaSchema), controller.create);
router.get(
  '/',
  requireRole('ADMINISTRADOR'),
  validate(ventaListQuerySchema, 'query'),
  controller.list,
);
router.get('/:id/ticket', validate(idParamSchema, 'params'), controller.ticket);
router.post(
  '/:id/anular',
  requireRole('ADMINISTRADOR'),
  validate(idParamSchema, 'params'),
  controller.anular,
);
router.get('/:id', validate(idParamSchema, 'params'), controller.get);

module.exports = router;
