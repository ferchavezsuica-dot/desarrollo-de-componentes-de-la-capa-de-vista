'use strict';

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

const badRequest = (message, details) => new HttpError(400, message, details);
const unauthorized = (message = 'No autenticado') => new HttpError(401, message);
const forbidden = (message = 'No autorizado') => new HttpError(403, message);
const notFound = (message = 'Recurso no encontrado') => new HttpError(404, message);
const conflict = (message, details) => new HttpError(409, message, details);

module.exports = {
  HttpError,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  conflict,
};
