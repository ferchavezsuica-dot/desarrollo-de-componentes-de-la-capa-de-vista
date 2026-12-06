'use strict';

const express = require('express');
const controller = require('../controllers/stock.controller');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  stockQuerySchema,
  kardexQuerySchema,
  createAjusteSchema,
} = require('../validators/stock.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', validate(stockQuerySchema, 'query'), controller.list);
router.get('/kardex', validate(kardexQuerySchema, 'query'), controller.kardex);
router.post(
  '/ajustes',
  requireRole('ADMINISTRADOR'),
  validate(createAjusteSchema),
  controller.crearAjuste,
);

module.exports = router;
