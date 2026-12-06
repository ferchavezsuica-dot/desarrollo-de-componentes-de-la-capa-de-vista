'use strict';

const express = require('express');
const controller = require('../controllers/productos.controller');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { idParamSchema } = require('../validators/common.validator');
const {
  createProductoSchema,
  updateProductoSchema,
  searchProductoQuerySchema,
} = require('../validators/producto.validator');

const router = express.Router();

router.use(authenticate);

router.get('/buscar', validate(searchProductoQuerySchema, 'query'), controller.search);
router.get('/', controller.list);
router.get('/:id', validate(idParamSchema, 'params'), controller.get);
router.post(
  '/',
  requireRole('ADMINISTRADOR'),
  validate(createProductoSchema),
  controller.create,
);
router.put(
  '/:id',
  requireRole('ADMINISTRADOR'),
  validate(idParamSchema, 'params'),
  validate(updateProductoSchema),
  controller.update,
);
router.delete(
  '/:id',
  requireRole('ADMINISTRADOR'),
  validate(idParamSchema, 'params'),
  controller.remove,
);

module.exports = router;
