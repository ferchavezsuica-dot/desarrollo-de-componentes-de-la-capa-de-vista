'use strict';

const express = require('express');
const controller = require('../controllers/compras.controller');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { idParamSchema } = require('../validators/common.validator');
const {
  createCompraSchema,
  compraListQuerySchema,
} = require('../validators/compra.validator');

const router = express.Router();

router.use(authenticate, requireRole('ADMINISTRADOR'));

router.get('/', validate(compraListQuerySchema, 'query'), controller.list);
router.get('/:id', validate(idParamSchema, 'params'), controller.get);
router.post('/', validate(createCompraSchema), controller.create);

module.exports = router;
