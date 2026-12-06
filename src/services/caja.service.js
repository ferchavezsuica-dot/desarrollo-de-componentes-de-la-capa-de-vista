'use strict';

const cajaRepository = require('../repositories/caja.repository');
const { withTransaction } = require('../db/pool');
const { assertStoreAccess } = require('../utils/access');
const { conflict, notFound } = require('../utils/http-error');
const { toNumber, round2 } = require('../utils/money');

function normalize(sesion) {
  if (!sesion) return null;
  const montoInicial = round2(toNumber(sesion.monto_inicial));
  const ventasEfectivo = round2(toNumber(sesion.ventas_efectivo));
  const montoFinal =
    sesion.monto_final === null || sesion.monto_final === undefined
      ? null
      : round2(toNumber(sesion.monto_final));
  const esperado = round2(montoInicial + ventasEfectivo);
  return {
    ...sesion,
    monto_inicial: montoInicial,
    ventas_efectivo: ventasEfectivo,
    monto_final: montoFinal,
    efectivo_esperado: esperado,
    diferencia: montoFinal === null ? null : round2(montoFinal - esperado),
  };
}

async function abrir(user, input) {
  assertStoreAccess(user, input.tienda_id);

  const id = await withTransaction(async (conn) => {
    await cajaRepository.lockTienda(conn, input.tienda_id);
    const abierta = await cajaRepository.findOpenByTiendaForUpdate(conn, input.tienda_id);
    if (abierta) throw conflict('Ya existe una caja abierta para esta tienda');

    return cajaRepository.create(conn, {
      id_tienda: input.tienda_id,
      id_usuario_apertura: user.id_usuario,
      monto_inicial: input.monto_inicial,
    });
  });

  return getById(id);
}

async function cerrar(user, input) {
  const id = await withTransaction(async (conn) => {
    const sesion = await cajaRepository.findByIdForUpdate(conn, input.id_caja_sesion);
    if (!sesion) throw notFound('Sesión de caja no encontrada');
    assertStoreAccess(user, sesion.id_tienda);
    if (sesion.estado === 'CERRADA') throw conflict('La caja ya está cerrada');

    await cajaRepository.close(conn, input.id_caja_sesion, {
      id_usuario_cierre: user.id_usuario,
      monto_final: input.monto_final,
    });
    return input.id_caja_sesion;
  });

  return getById(id);
}

async function getById(id) {
  const sesion = await cajaRepository.findById(id);
  if (!sesion) throw notFound('Sesión de caja no encontrada');
  return normalize(sesion);
}

async function actual(user, idTienda) {
  assertStoreAccess(user, idTienda);
  return normalize(await cajaRepository.findOpenByTienda(idTienda));
}

async function list(user, idTienda) {
  assertStoreAccess(user, idTienda);
  const rows = await cajaRepository.list(idTienda);
  return rows.map(normalize);
}

module.exports = { abrir, cerrar, actual, list, getById };
