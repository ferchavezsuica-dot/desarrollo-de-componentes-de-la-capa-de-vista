#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const DB_NAME = process.env.DB_NAME || 'surtia';
const DB_HOST = process.env.DB_HOST || '127.0.0.1';
const DB_PORT = Number(process.env.DB_PORT || 3306);
const ADMIN_USER = process.env.DB_ADMIN_USER || 'root';
const ADMIN_PASSWORD = process.env.DB_ADMIN_PASSWORD || '';
const APP_USER = process.env.DB_USER || 'surtia';
const APP_PASSWORD = process.env.DB_PASSWORD || 'surtia';

const RESET = process.argv.includes('--reset');
const SCHEMA_FILE = path.join(__dirname, 'schema.sql');
const SEED_FILE = path.join(__dirname, 'seed.sql');

function readSql(file) {
  return fs.readFileSync(file, 'utf8');
}

async function countBaseTables(conn) {
  const [rows] = await conn.query(
    `SELECT COUNT(*) AS total
       FROM information_schema.tables
      WHERE table_schema = ? AND table_type = 'BASE TABLE'`,
    [DB_NAME],
  );
  return Number(rows[0].total);
}

async function ensureProductoImagenColumn(conn) {
  const [rows] = await conn.query(
    `SELECT column_name
       FROM information_schema.columns
      WHERE table_schema = ? AND table_name = 'producto' AND column_name = 'imagen_url'`,
    [DB_NAME],
  );
  if (rows.length === 0) {
    await conn.query(
      'ALTER TABLE producto ADD COLUMN imagen_url VARCHAR(500) NULL AFTER stock_minimo',
    );
    console.log('[db] columna producto.imagen_url agregada');
  }
}

async function ensureAppUser(conn) {
  if (APP_USER === ADMIN_USER) return;
  const user = mysql.escape(APP_USER);
  const password = mysql.escape(APP_PASSWORD);
  try {
    await conn.query(`CREATE USER IF NOT EXISTS ${user}@'%' IDENTIFIED BY ${password}`);
    await conn.query(`GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO ${user}@'%'`);
    await conn.query(
      `CREATE USER IF NOT EXISTS ${user}@'localhost' IDENTIFIED BY ${password}`,
    );
    await conn.query(`GRANT ALL PRIVILEGES ON \`${DB_NAME}\`.* TO ${user}@'localhost'`);
    await conn.query('FLUSH PRIVILEGES');
    console.log(`[db] usuario de aplicación asegurado: ${APP_USER}`);
  } catch (err) {
    console.warn(
      `[db] aviso: no se pudo crear el usuario '${APP_USER}' (${err.code || err.message}).`,
    );
    console.warn('[db] crea el usuario manualmente o ajusta DB_USER/DB_PASSWORD en .env');
  }
}

async function main() {
  const admin = await mysql.createConnection({
    host: DB_HOST,
    port: DB_PORT,
    user: ADMIN_USER,
    password: ADMIN_PASSWORD,
    multipleStatements: true,
  });

  try {
    if (RESET) {
      await admin.query(`DROP DATABASE IF EXISTS \`${DB_NAME}\``);
      console.log(`[db] base de datos '${DB_NAME}' eliminada (--reset)`);
    }

    await admin.query(
      `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`
       CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    console.log(`[db] base de datos '${DB_NAME}' lista`);

    await ensureAppUser(admin);

    await admin.query(`USE \`${DB_NAME}\``);

    const existing = await countBaseTables(admin);
    if (existing === 0 || RESET) {
      await admin.query(readSql(SCHEMA_FILE));
      console.log('[db] esquema aplicado (18 tablas + 7 vistas)');
    } else {
      console.log(`[db] esquema existente (${existing} tablas); se omite schema.sql`);
    }

    await ensureProductoImagenColumn(admin);
    await admin.query(readSql(SEED_FILE));
    console.log('[db] seed aplicado');

    const [tables] = await admin.query(
      `SELECT COUNT(*) AS total FROM information_schema.tables
        WHERE table_schema = ? AND table_type = 'BASE TABLE'`,
      [DB_NAME],
    );
    const [views] = await admin.query(
      `SELECT COUNT(*) AS total FROM information_schema.views
        WHERE table_schema = ?`,
      [DB_NAME],
    );
    console.log(`[db] tablas base: ${tables[0].total}`);
    console.log(`[db] vistas: ${views[0].total}`);
  } finally {
    await admin.end();
  }
}

main().catch((err) => {
  console.error('[db] error:', err.message);
  if (
    err.code === 'ER_ACCESS_DENIED_ERROR' ||
    err.code === 'ER_ACCESS_DENIED_NO_PASSWORD_ERROR'
  ) {
    console.error(
      '[db] revisa DB_ADMIN_USER/DB_ADMIN_PASSWORD en .env. Si usas MariaDB con ' +
        'auth_socket, ejecuta con un usuario administrador del sistema.',
    );
  }
  process.exitCode = 1;
});
