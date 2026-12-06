'use strict';

function pad(value, length) {
  return String(value).padStart(length, '0');
}

function generarComprobante(idTienda) {
  const fecha = new Date();
  const fechaCodigo = `${fecha.getFullYear()}${pad(fecha.getMonth() + 1, 2)}${pad(
    fecha.getDate(),
    2,
  )}`;
  const aleatorio = pad(Math.floor(Math.random() * 10_000), 4);
  return `B${pad(idTienda, 3)}-${fechaCodigo}-${aleatorio}`;
}

module.exports = { generarComprobante };
