import { describe, it, expect } from 'vitest';
import comprobanteModule from '../../src/utils/comprobante.js';

const { generarComprobante } = comprobanteModule;

describe('comprobante interno', () => {
  it('genera un comprobante con formato B###-YYYYMMDD-####', () => {
    const numero = generarComprobante(1);
    expect(numero).toMatch(/^B\d{3}-\d{8}-\d{4}$/);
  });

  it('incluye el identificador de tienda con padding', () => {
    expect(generarComprobante(7).startsWith('B007-')).toBe(true);
  });

  it('genera valores distintos', () => {
    const numeros = new Set();
    for (let i = 0; i < 50; i += 1) numeros.add(generarComprobante(1));
    expect(numeros.size).toBeGreaterThan(1);
  });
});
