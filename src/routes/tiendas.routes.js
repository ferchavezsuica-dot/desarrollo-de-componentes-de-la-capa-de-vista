'use strict';

const express = require('express');
const controller = require('../controllers/tiendas.controller');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { idParamSchema } = require('../validators/common.validator');
const {
  createTiendaSchema,
  updateTiendaSchema,
} = require('../validators/tienda.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', controller.list);
router.get('/:id', validate(idParamSchema, 'params'), controller.get);
router.post(
  '/',
  requireRole('ADMINISTRADOR'),
  validate(createTiendaSchema),
  controller.create,
);
router.put(
  '/:id',
  requireRole('ADMINISTRADOR'),
  validate(idParamSchema, 'params'),
  validate(updateTiendaSchema),
  controller.update,
);
router.delete(
  '/:id',
  requireRole('ADMINISTRADOR'),
  validate(idParamSchema, 'params'),
  controller.remove,
);

module.exports = router;
