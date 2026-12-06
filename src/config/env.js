'use strict';

const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });

function toInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseDurationMs(value, fallbackMs) {
  if (!value) return fallbackMs;
  const match = /^(\d+)([smhd])$/.exec(String(value).trim());
  if (!match) return fallbackMs;
  const amount = Number(match[1]);
  const unit = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[match[2]];
  return amount * unit;
}

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '8h';

const config = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: toInt(process.env.PORT, 3000),
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: toInt(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || 'surtia',
    password: process.env.DB_PASSWORD || 'surtia',
    database: process.env.DB_NAME || 'surtia',
  },
  jwtSecret: process.env.JWT_SECRET || 'surtia-dev-secret-change-me',
  jwtExpiresIn,
  cookieName: process.env.COOKIE_NAME || 'surtia_token',
  cookieMaxAgeMs: parseDurationMs(jwtExpiresIn, 8 * 3_600_000),
  bcryptRounds: toInt(process.env.BCRYPT_ROUNDS, 10),
  loginRateWindowMs: toInt(process.env.LOGIN_RATE_WINDOW_MS, 900_000),
  loginRateMax: toInt(process.env.LOGIN_RATE_MAX, 20),
};

if (config.isProduction && config.jwtSecret === 'surtia-dev-secret-change-me') {
  throw new Error('JWT_SECRET debe definirse en producción');
}

module.exports = { config };
