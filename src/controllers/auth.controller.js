'use strict';

const authService = require('../services/auth.service');
const { config } = require('../config/env');
const { asyncHandler } = require('../utils/async-handler');

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { usuario, token } = await authService.login(email, password);
  res.cookie(config.cookieName, token, authService.cookieOptions());
  res.json({ usuario });
});

const logout = (req, res) => {
  res.clearCookie(config.cookieName, {
    httpOnly: true,
    sameSite: 'strict',
    secure: config.isProduction,
    path: '/',
  });
  res.status(204).end();
};

const me = asyncHandler(async (req, res) => {
  const usuario = await authService.profile(req.user.id_usuario);
  res.json({ usuario });
});

module.exports = { login, logout, me };
