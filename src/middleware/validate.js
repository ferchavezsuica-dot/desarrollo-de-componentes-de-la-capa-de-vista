'use strict';

const { ZodError } = require('zod');
const { HttpError } = require('../utils/http-error');

function formatIssues(error) {
  if (!(error instanceof ZodError)) return error.message;
  return error.issues
    .map((issue) => `${issue.path.join('.') || 'valor'}: ${issue.message}`)
    .join('; ');
}

function validate(schema, source = 'body') {
  return function validateMiddleware(req, _res, next) {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(new HttpError(400, formatIssues(result.error)));
    }
    req[source] = result.data;
    return next();
  };
}

module.exports = { validate };
