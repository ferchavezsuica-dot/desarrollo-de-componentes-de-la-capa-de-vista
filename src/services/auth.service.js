'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { config } = require('../config/env');
const usuarioRepository = require('../repositories/usuario.repository');
const { unauthorized, forbidden } = require('../utils/http-error');

function toSafeUser(user) {
  if (!user) return null;
  const { password_hash: _passwordHash, ...safe } = user;
  return safe;
}

async function login(email, password) {
  const user = await usuarioRepository.findByEmail(email);
  if (!user) throw unauthorized('Credenciales inválidas');

  const matches = await bcrypt.compare(password, user.password_hash);
  if (!matches) throw unauthorized('Credenciales inválidas');
  if (!user.activo) throw forbidden('Usuario inactivo');

  const tiendas = await usuarioRepository.findTiendas(user.id_usuario);
  const safeUser = toSafeUser({ ...user, tiendas });

  const token = jwt.sign(
    { sub: String(user.id_usuario), rol: user.rol },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn },
  );

  return { usuario: safeUser, token };
}

async function profile(idUsuario) {
  const user = await usuarioRepository.findByIdWithRolAndTiendas(idUsuario);
  if (!user || !user.activo) throw unauthorized('Sesión inválida');
  return toSafeUser(user);
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: config.isProduction,
    path: '/',
    maxAge: config.cookieMaxAgeMs,
  };
}

module.exports = { login, profile, cookieOptions, toSafeUser };
