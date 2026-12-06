'use strict';

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function round2(value) {
  return Math.round((toNumber(value) + Number.EPSILON) * 100) / 100;
}

function round3(value) {
  return Math.round((toNumber(value) + Number.EPSILON) * 1000) / 1000;
}

module.exports = { toNumber, round2, round3 };
