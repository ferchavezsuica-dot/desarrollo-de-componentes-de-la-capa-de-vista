'use strict';

const tiendaRepository = require('../repositories/tienda.repository');
const { withTransaction } = require('../db/pool');
const { notFound } = require('../utils/http-error');

async function list() {
  return tiendaRepository.list();
}

async function getById(id) {
  const tienda = await tiendaRepository.findById(id);
  if (!tienda) throw notFound('Tienda no encontrada');
  return tienda;
}

async function create(input) {
  const id = await withTransaction((conn) => tiendaRepository.create(conn, input));
  return getById(id);
}

async function update(id, input) {
  await getById(id);
  await withTransaction((conn) => tiendaRepository.update(conn, id, input));
  return getById(id);
}

async function deactivate(id) {
  await getById(id);
  await withTransaction((conn) => tiendaRepository.deactivate(conn, id));
  return { id_tienda: id, activo: false };
}

module.exports = { list, getById, create, update, deactivate };
