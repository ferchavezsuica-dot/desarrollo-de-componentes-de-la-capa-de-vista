'use strict';

const { forbidden } = require('./http-error');

function userHasStore(user, idTienda) {
  return (user.tiendas || []).some(
    (tienda) => Number(tienda.id_tienda) === Number(idTienda),
  );
}

function assertStoreAccess(user, idTienda) {
  if (!userHasStore(user, idTienda)) {
    throw forbidden('No tienes acceso a la tienda indicada');
  }
}

function isAdmin(user) {
  return user && user.rol === 'ADMINISTRADOR';
}

module.exports = { userHasStore, assertStoreAccess, isAdmin };
