'use strict';

const { withTransaction } = require('../db/pool');
const productoRepository = require('../repositories/producto.repository');
const stockRepository = require('../repositories/stock.repository');
const ventaRepository = require('../repositories/venta.repository');
const medioPagoRepository = require('../repositories/medio-pago.repository');
const { assertStoreAccess, isAdmin } = require('../utils/access');
const { badRequest, conflict, forbidden, notFound } = require('../utils/http-error');
const { toNumber, round2, round3 } = require('../utils/money');
const { generarComprobante } = require('../utils/comprobante');

function mergeItems(items) {
  const merged = new Map();
  for (const item of items) {
    const idProducto = Number(item.id_producto);
    const cantidad = round3(toNumber(item.cantidad));
    merged.set(idProducto, round3((merged.get(idProducto) || 0) + cantidad));
  }
  return merged;
}

async function crearVenta(user, input) {
  assertStoreAccess(user, input.tienda_id);

  const medio = await medioPagoRepository.findByName(input.medio_pago || 'EFECTIVO');
  if (!medio || !medio.activo) throw badRequest('Medio de pago inválido');
  const esEfectivo = medio.nombre === 'EFECTIVO';

  const merged = mergeItems(input.items);
  if (merged.size === 0) throw badRequest('La venta no tiene productos');

  const productIds = [...merged.keys()];
  const montoRecibidoInput = round2(toNumber(input.monto_recibido));

  return withTransaction(async (conn) => {
    const productos = await productoRepository.findByIds(conn, productIds);
    const productMap = new Map(productos.map((p) => [Number(p.id_producto), p]));

    for (const idProducto of productIds) {
      if (!productMap.has(idProducto)) {
        throw notFound(`Producto ${idProducto} no encontrado o inactivo`);
      }
    }

    const lotes = await stockRepository.lockLotesByProducts(conn, productIds);
    const lotIds = lotes.map((lote) => lote.id_lote);
    const stockRows = await stockRepository.stockByLots(conn, input.tienda_id, lotIds);
    const stockMap = new Map(
      stockRows.map((row) => [Number(row.id_lote), toNumber(row.cantidad)]),
    );

    const detalles = [];
    for (const [idProducto, cantidad] of merged.entries()) {
      const producto = productMap.get(idProducto);
      const precio = round2(toNumber(producto.precio));
      let pendiente = cantidad;

      const lotesProducto = lotes.filter(
        (lote) => Number(lote.id_producto) === idProducto,
      );

      for (const lote of lotesProducto) {
        if (pendiente <= 0) break;
        const disponible = stockMap.get(Number(lote.id_lote)) || 0;
        if (disponible <= 0) continue;

        const tomar = round3(Math.min(pendiente, disponible));
        if (tomar <= 0) continue;

        detalles.push({
          id_lote: lote.id_lote,
          id_producto: idProducto,
          codigo: producto.codigo,
          nombre: producto.nombre,
          cantidad: tomar,
          precio_unitario: precio,
          subtotal: round2(tomar * precio),
        });

        stockMap.set(Number(lote.id_lote), round3(disponible - tomar));
        pendiente = round3(pendiente - tomar);
      }

      if (pendiente > 0) {
        throw conflict(`Stock insuficiente para el producto ${producto.nombre}`);
      }
    }

    const total = round2(detalles.reduce((acc, d) => acc + d.subtotal, 0));
    const montoRecibido = esEfectivo ? montoRecibidoInput : total;
    if (esEfectivo && montoRecibido < total) {
      throw badRequest('El efectivo recibido es menor al total de la venta');
    }

    const numeroComprobante = generarComprobante(input.tienda_id);
    const idVenta = await ventaRepository.insertVenta(conn, {
      id_tienda: input.tienda_id,
      id_usuario: user.id_usuario,
      id_medio_pago: medio.id_medio_pago,
      id_caja_sesion: input.id_caja_sesion || null,
      monto_recibido: montoRecibido,
      numero_comprobante: numeroComprobante,
    });

    for (const detalle of detalles) {
      await ventaRepository.insertDetalle(conn, {
        id_venta: idVenta,
        id_lote: detalle.id_lote,
        cantidad: detalle.cantidad,
        precio_unitario: detalle.precio_unitario,
      });
    }

    return {
      id_venta: idVenta,
      numero_comprobante: numeroComprobante,
      tienda_id: input.tienda_id,
      medio_pago: medio.nombre,
      total,
      monto_recibido: montoRecibido,
      vuelto: esEfectivo ? round2(montoRecibido - total) : 0,
      detalle: detalles,
    };
  });
}

async function anularVenta(user, id) {
  if (!isAdmin(user)) throw forbidden('Solo el Administrador puede anular ventas');

  await withTransaction(async (conn) => {
    const [rows] = await conn.query(
      `SELECT id_venta, id_tienda, estado
         FROM venta
        WHERE id_venta = ?
        LIMIT 1
        FOR UPDATE`,
      [id],
    );
    const venta = rows[0];
    if (!venta) throw notFound('Venta no encontrada');
    assertStoreAccess(user, venta.id_tienda);
    if (venta.estado === 'ANULADA') {
      throw conflict('La venta ya está anulada');
    }
    await conn.query("UPDATE venta SET estado = 'ANULADA' WHERE id_venta = ?", [id]);
  });

  return getById(user, id);
}

async function list(user, filters) {
  if (!isAdmin(user)) throw forbidden('Solo el Administrador accede a las ventas');
  assertStoreAccess(user, filters.idTienda);
  const rows = await ventaRepository.list(filters);
  return rows.map((row) => ({
    ...row,
    total: round2(toNumber(row.total)),
    monto_recibido: round2(toNumber(row.monto_recibido)),
  }));
}

async function getById(user, id) {
  const venta = await ventaRepository.findById(id);
  if (!venta) throw notFound('Venta no encontrada');
  if (!isAdmin(user) && Number(venta.id_usuario) !== Number(user.id_usuario)) {
    throw forbidden('No puedes ver esta venta');
  }
  return normalizeVenta(venta);
}

function normalizeVenta(venta) {
  const total = round2(toNumber(venta.total));
  const montoRecibido = round2(toNumber(venta.monto_recibido));
  return {
    ...venta,
    total,
    monto_recibido: montoRecibido,
    vuelto: round2(montoRecibido - total),
    detalle: (venta.detalle || []).map((linea) => ({
      ...linea,
      cantidad: toNumber(linea.cantidad),
      precio_unitario: round2(toNumber(linea.precio_unitario)),
      subtotal: round2(toNumber(linea.subtotal)),
    })),
  };
}

async function getTicket(user, id) {
  return getById(user, id);
}

module.exports = { crearVenta, list, getById, getTicket, anularVenta };
