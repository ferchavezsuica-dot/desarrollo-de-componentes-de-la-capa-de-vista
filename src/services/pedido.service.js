'use strict';

const pedidoRepository = require('../repositories/pedido.repository');
const productoRepository = require('../repositories/producto.repository');
const proveedorRepository = require('../repositories/proveedor.repository');
const { withTransaction } = require('../db/pool');
const { assertStoreAccess } = require('../utils/access');
const { badRequest, conflict, notFound } = require('../utils/http-error');
const { toNumber, round2 } = require('../utils/money');

const TRANSICIONES = {
  BORRADOR: ['ENVIADO', 'CANCELADO'],
  ENVIADO: ['CANCELADO'],
};

async function create(user, input) {
  assertStoreAccess(user, input.tienda_id);

  const idPedido = await withTransaction(async (conn) => {
    const proveedor = await proveedorRepository.findById(input.id_proveedor);
    if (!proveedor || !proveedor.activo) {
      throw badRequest('Proveedor inválido o inactivo');
    }

    const productIds = [...new Set(input.items.map((item) => Number(item.id_producto)))];
    const productos = await productoRepository.findByIds(conn, productIds);
    if (productos.length !== productIds.length) {
      throw notFound('Uno o más productos no existen o están inactivos');
    }

    const id = await pedidoRepository.createPedido(conn, {
      id_proveedor: input.id_proveedor,
      id_tienda: input.tienda_id,
      id_usuario: user.id_usuario,
      observacion: input.observacion,
    });

    for (const item of input.items) {
      await pedidoRepository.createDetalle(conn, {
        id_pedido: id,
        id_producto: item.id_producto,
        cantidad: item.cantidad,
        costo_unitario_estimado: item.costo_unitario_estimado,
      });
    }

    return id;
  });

  return getById(idPedido);
}

async function list(user, filters) {
  if (filters.idTienda) assertStoreAccess(user, filters.idTienda);
  const rows = await pedidoRepository.list(filters);
  return rows.map((row) => ({
    ...row,
    total_estimado: round2(toNumber(row.total_estimado)),
  }));
}

async function getById(id) {
  const pedido = await pedidoRepository.findById(id);
  if (!pedido) throw notFound('Pedido no encontrado');
  return {
    ...pedido,
    total_estimado: round2(toNumber(pedido.total_estimado)),
    detalle: pedido.detalle.map((linea) => ({
      ...linea,
      cantidad: toNumber(linea.cantidad),
      costo_unitario_estimado: round2(toNumber(linea.costo_unitario_estimado)),
      subtotal_estimado: round2(toNumber(linea.subtotal_estimado)),
    })),
  };
}

async function cambiarEstado(user, id, estado) {
  const pedido = await pedidoRepository.findById(id);
  if (!pedido) throw notFound('Pedido no encontrado');
  assertStoreAccess(user, pedido.id_tienda);

  const permitidos = TRANSICIONES[pedido.estado] || [];
  if (!permitidos.includes(estado)) {
    throw conflict(`No se puede cambiar el pedido de ${pedido.estado} a ${estado}`);
  }

  await withTransaction((conn) => pedidoRepository.updateEstado(conn, id, estado));
  return getById(id);
}

module.exports = { create, list, getById, cambiarEstado };
