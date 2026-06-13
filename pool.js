import pg from 'pg';
import { config } from '../../config/index.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: process.env.PGSSL === 'false' ? false : { rejectUnauthorized: false },
});

export function query(text, params) {
  return pool.query(text, params);
}
