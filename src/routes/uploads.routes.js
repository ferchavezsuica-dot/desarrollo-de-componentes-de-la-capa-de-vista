'use strict';

const express = require('express');
const controller = require('../controllers/uploads.controller');
const { upload } = require('../middleware/upload');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireRole('ADMINISTRADOR'));
router.post('/productos', upload.single('archivo'), controller.uploadProducto);

module.exports = router;
