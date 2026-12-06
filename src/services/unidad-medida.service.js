'use strict';

const unidadRepository = require('../repositories/unidad-medida.repository');
const { withTransaction } = require('../db/pool');
const { conflict, notFound } = require('../utils/http-error');

async function list() {
  return unidadRepository.list();
}

async function getById(id) {
  const unidad = await unidadRepository.findById(id);
  if (!unidad) throw notFound('Unidad de medida no encontrada');
  return unidad;
}

async function create(input) {
  const id = await withTransaction((conn) => unidadRepository.create(conn, input));
  return getById(id);
}

async function update(id, input) {
  await getById(id);
  await withTransaction((conn) => unidadRepository.update(conn, id, input));
  return getById(id);
}

async function remove(id) {
  await getById(id);
  const usados = await unidadRepository.countProductos(id);
  if (usados > 0) {
    throw conflict('La unidad está asignada a productos y no puede eliminarse');
  }
  await withTransaction((conn) => unidadRepository.remove(conn, id));
  return { id_unidad: id, eliminada: true };
}

module.exports = { list, getById, create, update, remove };
