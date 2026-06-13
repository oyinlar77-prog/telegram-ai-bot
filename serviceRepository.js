import { query } from '../infrastructure/db/pool.js';

export async function getService(key) {
  const res = await query('SELECT * FROM services WHERE key = $1', [key]);
  return res.rows[0] || null;
}

export async function listServices() {
  const res = await query('SELECT * FROM services ORDER BY key');
  return res.rows;
}

export async function updateService(key, { isPaid, price, dailyLimit }) {
  const res = await query(
    `UPDATE services
        SET is_paid = COALESCE($2, is_paid),
            price = COALESCE($3, price),
            daily_limit = COALESCE($4, daily_limit)
      WHERE key = $1
      RETURNING *`,
    [key, isPaid ?? null, price ?? null, dailyLimit ?? null]
  );
  return res.rows[0] || null;
}
