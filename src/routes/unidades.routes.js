'use strict';

const express = require('express');
const controller = require('../controllers/unidades.controller');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { idParamSchema } = require('../validators/common.validator');
const {
  createUnidadSchema,
  updateUnidadSchema,
} = require('../validators/unidad-medida.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', controller.list);
router.get('/:id', validate(idParamSchema, 'params'), controller.get);
router.post(
  '/',
  requireRole('ADMINISTRADOR'),
  validate(createUnidadSchema),
  controller.create,
);
router.put(
  '/:id',
  requireRole('ADMINISTRADOR'),
  validate(idParamSchema, 'params'),
  validate(updateUnidadSchema),
  controller.update,
);
router.delete(
  '/:id',
  requireRole('ADMINISTRADOR'),
  validate(idParamSchema, 'params'),
  controller.remove,
);

module.exports = router;
