'use strict';

const express = require('express');
const controller = require('../controllers/pedidos.controller');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { idParamSchema } = require('../validators/common.validator');
const {
  createPedidoSchema,
  updatePedidoEstadoSchema,
  pedidoListQuerySchema,
} = require('../validators/pedido.validator');

const router = express.Router();

router.use(authenticate, requireRole('ADMINISTRADOR'));

router.get('/', validate(pedidoListQuerySchema, 'query'), controller.list);
router.get('/:id', validate(idParamSchema, 'params'), controller.get);
router.post('/', validate(createPedidoSchema), controller.create);
router.patch(
  '/:id/estado',
  validate(idParamSchema, 'params'),
  validate(updatePedidoEstadoSchema),
  controller.updateEstado,
);

module.exports = router;
