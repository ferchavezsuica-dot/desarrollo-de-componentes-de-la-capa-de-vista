'use strict';

const stockRepository = require('../repositories/stock.repository');
const { withTransaction } = require('../db/pool');
const { assertStoreAccess } = require('../utils/access');
const { conflict, notFound } = require('../utils/http-error');
const { toNumber, round3 } = require('../utils/money');

async function listStock(user, idTienda) {
  assertStoreAccess(user, idTienda);
  return stockRepository.listStock(idTienda);
}

async function kardex(user, filters) {
  assertStoreAccess(user, filters.idTienda);
  return stockRepository.kardex(filters);
}

async function stockBajo(user, idTienda) {
  assertStoreAccess(user, idTienda);
  return stockRepository.stockBajo(idTienda);
}

async function crearAjuste(user, input) {
  assertStoreAccess(user, input.tienda_id);

  return withTransaction(async (conn) => {
    const idAjuste = await stockRepository.createAjuste(conn, {
      id_tienda: input.tienda_id,
      id_usuario: user.id_usuario,
      motivo: input.motivo,
      observacion: input.observacion,
    });

    const lotIds = input.items.map((item) => item.id_lote);
    const lotes = await stockRepository.lockLotesByIds(conn, lotIds);
    const loteMap = new Map(lotes.map((lote) => [Number(lote.id_lote), lote]));

    for (const item of input.items) {
      if (!loteMap.has(Number(item.id_lote))) {
        throw notFound(`Lote ${item.id_lote} no encontrado`);
      }
    }

    const stockRows = await stockRepository.stockByLots(conn, input.tienda_id, lotIds);
    const stockMap = new Map(
      stockRows.map((row) => [Number(row.id_lote), toNumber(row.cantidad)]),
    );

    for (const item of input.items) {
      if (item.tipo === 'SALIDA') {
        const disponible = stockMap.get(Number(item.id_lote)) || 0;
        if (toNumber(item.cantidad) > disponible) {
          throw conflict(
            `Stock insuficiente en el lote ${item.id_lote} para el ajuste de salida`,
          );
        }
        stockMap.set(Number(item.id_lote), round3(disponible - toNumber(item.cantidad)));
      } else {
        stockMap.set(
          Number(item.id_lote),
          round3((stockMap.get(Number(item.id_lote)) || 0) + toNumber(item.cantidad)),
        );
      }

      await stockRepository.createDetalleAjuste(conn, {
        id_ajuste: idAjuste,
        id_lote: item.id_lote,
        cantidad: item.cantidad,
        tipo: item.tipo,
      });
    }

    return { id_ajuste: idAjuste, items: input.items.length };
  });
}

module.exports = { listStock, kardex, stockBajo, crearAjuste };
