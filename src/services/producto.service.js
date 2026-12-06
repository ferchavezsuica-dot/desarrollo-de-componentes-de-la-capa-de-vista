'use strict';

const productoRepository = require('../repositories/producto.repository');
const { withTransaction } = require('../db/pool');
const { notFound } = require('../utils/http-error');
const { isAdmin } = require('../utils/access');
const { toNumber } = require('../utils/money');

function sanitize(product, includeCost) {
  const normalized = {
    ...product,
    costo: toNumber(product.costo),
    precio: toNumber(product.precio),
    stock_minimo: toNumber(product.stock_minimo),
  };
  if (includeCost) return normalized;
  const { costo: _costo, ...withoutCost } = normalized;
  return withoutCost;
}

async function list(user) {
  const rows = await productoRepository.list();
  return rows.map((row) => sanitize(row, isAdmin(user)));
}

async function getById(id, user) {
  const product = await productoRepository.findById(id);
  if (!product) throw notFound('Producto no encontrado');
  return sanitize(product, isAdmin(user));
}

async function create(input, user) {
  const id = await withTransaction((conn) => productoRepository.create(conn, input));
  return getById(id, user);
}

async function update(id, input, user) {
  const existing = await productoRepository.findById(id);
  if (!existing) throw notFound('Producto no encontrado');
  await withTransaction((conn) => productoRepository.update(conn, id, input));
  return getById(id, user);
}

async function remove(id) {
  const existing = await productoRepository.findById(id);
  if (!existing) throw notFound('Producto no encontrado');
  await withTransaction((conn) => productoRepository.deactivate(conn, id));
  return { id_producto: id, activo: false };
}

function groupSearch(rows, includeCost) {
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.id_producto)) {
      map.set(row.id_producto, {
        id_producto: row.id_producto,
        codigo: row.codigo,
        codigo_barras: row.codigo_barras,
        nombre: row.nombre,
        id_unidad: row.id_unidad,
        unidad: row.unidad,
        unidad_abreviatura: row.unidad_abreviatura,
        costo: toNumber(row.costo),
        precio: toNumber(row.precio),
        stock_minimo: toNumber(row.stock_minimo),
        stock_total: 0,
        lotes: [],
      });
    }
    const product = map.get(row.id_producto);
    if (row.id_lote) {
      const cantidad = toNumber(row.cantidad_lote);
      product.lotes.push({
        id_lote: row.id_lote,
        codigo_lote: row.codigo_lote,
        fecha_vencimiento: row.fecha_vencimiento,
        cantidad,
      });
      product.stock_total = toNumber(product.stock_total + cantidad);
    }
  }
  return [...map.values()].map((product) => sanitize(product, includeCost));
}

async function search(q, idTienda, user) {
  const rows = await productoRepository.search(q, idTienda);
  return groupSearch(rows, isAdmin(user));
}

module.exports = { list, getById, create, update, remove, search };
