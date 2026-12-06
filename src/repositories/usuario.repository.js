'use strict';

const { pool } = require('../db/pool');

const BASE_SELECT = `
  SELECT u.id_usuario, u.nombre, u.email, u.password_hash, u.id_rol, u.activo,
         u.created_at, u.updated_at, r.nombre AS rol
    FROM usuario u
    JOIN rol r ON r.id_rol = u.id_rol
`;

async function findByEmail(email) {
  const [rows] = await pool.query(`${BASE_SELECT} WHERE u.email = ? LIMIT 1`, [email]);
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await pool.query(`${BASE_SELECT} WHERE u.id_usuario = ? LIMIT 1`, [id]);
  return rows[0] || null;
}

async function findTiendas(idUsuario) {
  const [rows] = await pool.query(
    `SELECT t.id_tienda, t.nombre, t.direccion
       FROM usuario_tienda ut
       JOIN tienda t ON t.id_tienda = ut.id_tienda
      WHERE ut.id_usuario = ? AND t.activo = TRUE
      ORDER BY t.id_tienda`,
    [idUsuario],
  );
  return rows;
}

async function findByIdWithRolAndTiendas(id) {
  const user = await findById(id);
  if (!user) return null;
  const tiendas = await findTiendas(id);
  return { ...user, tiendas };
}

async function list() {
  const [users] = await pool.query(`${BASE_SELECT} ORDER BY u.nombre`);
  const [assignments] = await pool.query(
    `SELECT ut.id_usuario, t.id_tienda, t.nombre
       FROM usuario_tienda ut
       JOIN tienda t ON t.id_tienda = ut.id_tienda
      ORDER BY t.nombre`,
  );
  const byUser = new Map();
  for (const row of assignments) {
    if (!byUser.has(row.id_usuario)) byUser.set(row.id_usuario, []);
    byUser.get(row.id_usuario).push({ id_tienda: row.id_tienda, nombre: row.nombre });
  }
  return users.map((user) => ({ ...user, tiendas: byUser.get(user.id_usuario) || [] }));
}

async function create(conn, data) {
  const [result] = await conn.query(
    `INSERT INTO usuario (nombre, email, password_hash, id_rol, activo)
     VALUES (?, ?, ?, ?, ?)`,
    [data.nombre, data.email, data.password_hash, data.id_rol, data.activo !== false],
  );
  return result.insertId;
}

async function update(conn, id, fields) {
  const allowed = {
    nombre: 'nombre',
    email: 'email',
    password_hash: 'password_hash',
    id_rol: 'id_rol',
    activo: 'activo',
  };
  const sets = [];
  const values = [];
  for (const [key, column] of Object.entries(allowed)) {
    if (fields[key] !== undefined) {
      sets.push(`${column} = ?`);
      values.push(fields[key]);
    }
  }
  if (sets.length === 0) return;
  values.push(id);
  await conn.query(`UPDATE usuario SET ${sets.join(', ')} WHERE id_usuario = ?`, values);
}

async function setTiendas(conn, idUsuario, tiendaIds) {
  await conn.query('DELETE FROM usuario_tienda WHERE id_usuario = ?', [idUsuario]);
  if (!tiendaIds || tiendaIds.length === 0) return;
  const values = tiendaIds.map((idTienda) => [idUsuario, idTienda]);
  await conn.query('INSERT INTO usuario_tienda (id_usuario, id_tienda) VALUES ?', [
    values,
  ]);
}

async function deactivate(conn, id) {
  await conn.query('UPDATE usuario SET activo = FALSE WHERE id_usuario = ?', [id]);
}

module.exports = {
  findByEmail,
  findById,
  findTiendas,
  findByIdWithRolAndTiendas,
  list,
  create,
  update,
  setTiendas,
  deactivate,
};
