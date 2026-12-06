'use strict';

const express = require('express');
const controller = require('../controllers/proveedores.controller');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { idParamSchema } = require('../validators/common.validator');
const {
  createProveedorSchema,
  updateProveedorSchema,
} = require('../validators/proveedor.validator');

const router = express.Router();

router.use(authenticate, requireRole('ADMINISTRADOR'));

router.get('/', controller.list);
router.get('/:id', validate(idParamSchema, 'params'), controller.get);
router.post('/', validate(createProveedorSchema), controller.create);
router.put(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateProveedorSchema),
  controller.update,
);
router.delete('/:id', validate(idParamSchema, 'params'), controller.remove);

module.exports = router;
