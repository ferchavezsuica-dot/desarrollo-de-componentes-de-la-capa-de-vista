'use strict';

const compraRepository = require('../repositories/compra.repository');
const productoRepository = require('../repositories/producto.repository');
const proveedorRepository = require('../repositories/proveedor.repository');
const { withTransaction } = require('../db/pool');
const { assertStoreAccess } = require('../utils/access');
const { badRequest, conflict, notFound } = require('../utils/http-error');
const { toNumber, round2 } = require('../utils/money');

async function create(user, input) {
  assertStoreAccess(user, input.tienda_id);

  const idCompra = await withTransaction(async (conn) => {
    const proveedor = await proveedorRepository.findById(input.id_proveedor);
    if (!proveedor || !proveedor.activo) {
      throw badRequest('Proveedor inválido o inactivo');
    }

    const productIds = [...new Set(input.items.map((item) => Number(item.id_producto)))];
    const productos = await productoRepository.findByIds(conn, productIds);
    if (productos.length !== productIds.length) {
      throw notFound('Uno o más productos no existen o están inactivos');
    }

    if (input.id_pedido) {
      const pedido = await compraRepository.findPedidoForUpdate(conn, input.id_pedido);
      if (!pedido) throw notFound('Pedido no encontrado');
      if (pedido.estado === 'RECIBIDO' || pedido.estado === 'CANCELADO') {
        throw conflict('El pedido ya está cerrado');
      }
      if (
        Number(pedido.id_tienda) !== Number(input.tienda_id) ||
        Number(pedido.id_proveedor) !== Number(input.id_proveedor)
      ) {
        throw badRequest('El pedido no corresponde a la tienda o proveedor indicado');
      }
    }

    const id = await compraRepository.createCompra(conn, {
      id_proveedor: input.id_proveedor,
      id_tienda: input.tienda_id,
      id_usuario: user.id_usuario,
      id_pedido: input.id_pedido || null,
    });

    for (const item of input.items) {
      let lote = await compraRepository.findLoteByProductoCodigo(
        conn,
        item.id_producto,
        item.codigo_lote,
      );
      if (!lote) {
        const idLote = await compraRepository.createLote(conn, {
          id_producto: item.id_producto,
          codigo_lote: item.codigo_lote,
          fecha_vencimiento: item.fecha_vencimiento || null,
        });
        lote = { id_lote: idLote };
      }

      await compraRepository.createDetalle(conn, {
        id_compra: id,
        id_lote: lote.id_lote,
        cantidad: item.cantidad,
        costo_unitario: item.costo_unitario,
      });
    }

    if (input.id_pedido) {
      await compraRepository.updatePedidoEstado(conn, input.id_pedido, 'RECIBIDO');
    }

    return id;
  });

  return getById(idCompra);
}

async function list(user, filters) {
  if (filters.idTienda) assertStoreAccess(user, filters.idTienda);
  const rows = await compraRepository.list(filters);
  return rows.map((row) => ({ ...row, total: round2(toNumber(row.total)) }));
}

async function getById(id) {
  const compra = await compraRepository.findById(id);
  if (!compra) throw notFound('Compra no encontrada');
  return {
    ...compra,
    total: round2(toNumber(compra.total)),
    detalle: compra.detalle.map((linea) => ({
      ...linea,
      cantidad: toNumber(linea.cantidad),
      costo_unitario: round2(toNumber(linea.costo_unitario)),
      subtotal: round2(toNumber(linea.subtotal)),
    })),
  };
}

module.exports = { create, list, getById };
