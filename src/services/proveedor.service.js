'use strict';

const proveedorRepository = require('../repositories/proveedor.repository');
const { withTransaction } = require('../db/pool');
const { notFound } = require('../utils/http-error');

async function list() {
  return proveedorRepository.list();
}

async function getById(id) {
  const proveedor = await proveedorRepository.findById(id);
  if (!proveedor) throw notFound('Proveedor no encontrado');
  return proveedor;
}

async function create(input) {
  const id = await withTransaction((conn) => proveedorRepository.create(conn, input));
  return getById(id);
}

async function update(id, input) {
  await getById(id);
  await withTransaction((conn) => proveedorRepository.update(conn, id, input));
  return getById(id);
}

async function deactivate(id) {
  await getById(id);
  await withTransaction((conn) => proveedorRepository.deactivate(conn, id));
  return { id_proveedor: id, activo: false };
}

module.exports = { list, getById, create, update, deactivate };
