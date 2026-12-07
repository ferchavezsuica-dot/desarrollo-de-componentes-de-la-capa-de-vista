'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { badRequest } = require('../utils/http-error');

const uploadDir = path.join(__dirname, '..', '..', 'public', 'uploads', 'productos');
fs.mkdirSync(uploadDir, { recursive: true });

const MIME_EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDir);
  },
  filename: (_req, file, callback) => {
    const extension = MIME_EXTENSIONS[file.mimetype];
    callback(null, `${Date.now()}-${crypto.randomUUID()}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!MIME_EXTENSIONS[file.mimetype]) {
      callback(badRequest('Solo se permiten imágenes JPG, PNG o WebP'));
      return;
    }
    callback(null, true);
  },
});

module.exports = { upload, uploadDir };
