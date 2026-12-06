import dotenv from 'dotenv';
import { afterAll } from 'vitest';

dotenv.config();

process.env.NODE_ENV = 'test';
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'surtia-test-secret';
}

afterAll(async () => {
  try {
    const module = await import('../src/db/pool.js');
    await module.default.closePool();
  } catch {
    // sin pool activo
  }
});
