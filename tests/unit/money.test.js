import { describe, it, expect } from 'vitest';
import moneyModule from '../../src/utils/money.js';

const { round2, round3, toNumber } = moneyModule;

describe('utilidades de dinero', () => {
  it('redondea a 2 decimales', () => {
    expect(round2(10.005)).toBe(10.01);
    expect(round2('3.555')).toBe(3.56);
    expect(round2(0)).toBe(0);
  });

  it('redondea a 3 decimales para cantidades', () => {
    expect(round3(1.2345)).toBe(1.235);
    expect(round3('2.0004')).toBe(2);
  });

  it('convierte valores no numéricos a 0', () => {
    expect(toNumber('abc')).toBe(0);
    expect(toNumber('12.5')).toBe(12.5);
    expect(toNumber(undefined, 5)).toBe(5);
  });

  it('calcula el vuelto como recibido menos total', () => {
    const total = round2(12.5);
    const recibido = round2(20);
    expect(round2(recibido - total)).toBe(7.5);
  });
});
