import { it, expect } from 'vitest';
import { describeDb, db } from '../helpers.js';

const DB_NAME = process.env.DB_NAME || 'surtia';

describeDb('Esquema de base de datos', () => {
  it('tiene 18 tablas base', async () => {
    const rows = await db.query(
      `SELECT COUNT(*) AS total
         FROM information_schema.tables
        WHERE table_schema = ? AND table_type = 'BASE TABLE'`,
      [DB_NAME],
    );
    expect(Number(rows[0].total)).toBe(18);
  });

  it('tiene exactamente 7 vistas', async () => {
    const rows = await db.query(
      `SELECT LOWER(table_name) AS name
         FROM information_schema.views
        WHERE table_schema = ?`,
      [DB_NAME],
    );
    const names = rows.map((row) => row.name).sort();
    expect(names).toEqual(
      [
        'v_caja_resumen',
        'v_compra_total',
        'v_kardex',
        'v_pedido_total',
        'v_stock_actual',
        'v_stock_bajo',
        'v_venta_total',
      ].sort(),
    );
  });

  it('no existen tablas stock ni kardex', async () => {
    const rows = await db.query(
      `SELECT LOWER(table_name) AS name
         FROM information_schema.tables
        WHERE table_schema = ? AND table_type = 'BASE TABLE'`,
      [DB_NAME],
    );
    const names = rows.map((row) => row.name);
    expect(names).not.toContain('stock');
    expect(names).not.toContain('kardex');
  });

  it('no existen columnas total/subtotal/vuelto/saldo', async () => {
    const rows = await db.query(
      `SELECT LOWER(c.column_name) AS column_name
         FROM information_schema.columns c
         JOIN information_schema.tables t
           ON t.table_schema = c.table_schema
          AND t.table_name = c.table_name
          AND t.table_type = 'BASE TABLE'
        WHERE c.table_schema = ?
          AND LOWER(c.column_name) IN ('total', 'subtotal', 'vuelto', 'saldo')`,
      [DB_NAME],
    );
    expect(rows.length).toBe(0);
  });

  it('producto tiene la columna imagen_url', async () => {
    const rows = await db.query(
      `SELECT LOWER(column_name) AS name
         FROM information_schema.columns
        WHERE table_schema = ? AND LOWER(table_name) = 'producto'`,
      [DB_NAME],
    );
    const columns = rows.map((row) => row.name);
    expect(columns).toContain('imagen_url');
  });

  it('stock_minimo vive en producto', async () => {
    const rows = await db.query(
      `SELECT LOWER(column_name) AS name
         FROM information_schema.columns
        WHERE table_schema = ? AND LOWER(table_name) = 'producto'`,
      [DB_NAME],
    );
    const columns = rows.map((row) => row.name);
    expect(columns).toContain('stock_minimo');
  });
});
