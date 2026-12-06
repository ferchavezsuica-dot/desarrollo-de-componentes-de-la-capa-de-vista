'use strict';

const app = require('./app');
const { config } = require('./config/env');
const { pool, closePool } = require('./db/pool');

const server = app.listen(config.port, () => {
  console.log(`[surtia] servidor escuchando en http://localhost:${config.port}`);
  console.log(`[surtia] entorno: ${config.nodeEnv}`);
});

pool
  .query('SELECT 1')
  .then(() => console.log('[surtia] conexión a base de datos OK'))
  .catch((error) => {
    console.warn('[surtia] no se pudo conectar a la base de datos:', error.message);
    console.warn('[surtia] revisa .env y ejecuta npm run db:setup');
  });

async function shutdown(signal) {
  console.log(`[surtia] cerrando (${signal})`);
  server.close(async () => {
    try {
      await closePool();
    } finally {
      process.exit(0);
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
