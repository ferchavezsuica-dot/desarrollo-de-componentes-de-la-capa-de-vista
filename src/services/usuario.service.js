'use strict';

const bcrypt = require('bcryptjs');
const usuarioRepository = require('../repositories/usuario.repository');
const { withTransaction } = require('../db/pool');
const { config } = require('../config/env');
const { notFound } = require('../utils/http-error');
const { toSafeUser } = require('./auth.service');

async function list() {
  const users = await usuarioRepository.list();
  return users.map(toSafeUser);
}

async function create(input) {
  const passwordHash = await bcrypt.hash(input.password, config.bcryptRounds);
  const id = await withTransaction(async (conn) => {
    const idUsuario = await usuarioRepository.create(conn, {
      nombre: input.nombre,
      email: input.email,
      password_hash: passwordHash,
      id_rol: input.id_rol,
      activo: input.activo,
    });
    await usuarioRepository.setTiendas(conn, idUsuario, input.tiendas || []);
    return idUsuario;
  });
  return getById(id);
}

async function getById(id) {
  const user = await usuarioRepository.findByIdWithRolAndTiendas(id);
  if (!user) throw notFound('Usuario no encontrado');
  return toSafeUser(user);
}

async function update(id, input) {
  const existing = await usuarioRepository.findById(id);
  if (!existing) throw notFound('Usuario no encontrado');

  const fields = {
    nombre: input.nombre,
    email: input.email,
    id_rol: input.id_rol,
    activo: input.activo,
  };
  if (input.password) {
    fields.password_hash = await bcrypt.hash(input.password, config.bcryptRounds);
  }

  await withTransaction(async (conn) => {
    await usuarioRepository.update(conn, id, fields);
    if (input.tiendas !== undefined) {
      await usuarioRepository.setTiendas(conn, id, input.tiendas);
    }
  });

  return getById(id);
}

async function deactivate(id) {
  const existing = await usuarioRepository.findById(id);
  if (!existing) throw notFound('Usuario no encontrado');
  await withTransaction((conn) => usuarioRepository.deactivate(conn, id));
  return { id_usuario: id, activo: false };
}

module.exports = { list, create, getById, update, deactivate };
