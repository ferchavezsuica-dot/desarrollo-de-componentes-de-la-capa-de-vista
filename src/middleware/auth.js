'use strict';

const jwt = require('jsonwebtoken');
const { config } = require('../config/env');
const usuarioRepository = require('../repositories/usuario.repository');
const { unauthorized, forbidden } = require('../utils/http-error');

function extractToken(req) {
  const cookieToken = req.cookies ? req.cookies[config.cookieName] : null;
  if (cookieToken) return cookieToken;

  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

async function authenticate(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) throw unauthorized('Sesión no iniciada');

    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret);
    } catch {
      throw unauthorized('Sesión inválida o expirada');
    }

    const user = await usuarioRepository.findByIdWithRolAndTiendas(Number(payload.sub));
    if (!user || !user.activo) throw unauthorized('Sesión inválida');

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

function requireRole(...roles) {
  return function roleGuard(req, _res, next) {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.rol)) {
      return next(forbidden('Tu rol no permite esta operación'));
    }
    return next();
  };
}

module.exports = { authenticate, requireRole };
