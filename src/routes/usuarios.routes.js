'use strict';

const express = require('express');
const controller = require('../controllers/usuarios.controller');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { idParamSchema } = require('../validators/common.validator');
const {
  createUsuarioSchema,
  updateUsuarioSchema,
} = require('../validators/usuario.validator');

const router = express.Router();

router.use(authenticate, requireRole('ADMINISTRADOR'));

router.get('/', controller.list);
router.get('/:id', validate(idParamSchema, 'params'), controller.get);
router.post('/', validate(createUsuarioSchema), controller.create);
router.put(
  '/:id',
  validate(idParamSchema, 'params'),
  validate(updateUsuarioSchema),
  controller.update,
);
router.delete('/:id', validate(idParamSchema, 'params'), controller.remove);

module.exports = router;
