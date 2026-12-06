'use strict';

const express = require('express');
const controller = require('../controllers/reportes.controller');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  reporteVentasQuerySchema,
  reporteStockBajoQuerySchema,
} = require('../validators/reporte.validator');

const router = express.Router();

router.use(authenticate, requireRole('ADMINISTRADOR'));

router.get('/ventas', validate(reporteVentasQuerySchema, 'query'), controller.ventas);
router.get(
  '/stock-bajo',
  validate(reporteStockBajoQuerySchema, 'query'),
  controller.stockBajo,
);

module.exports = router;
