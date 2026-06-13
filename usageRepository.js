import { query } from '../infrastructure/db/pool.js';

export async function recordUsage({ userId, serviceKey, topic, meta }) {
  await query(
    'INSERT INTO usage_history (user_id, service_key, topic, meta) VALUES ($1, $2, $3, $4)',
    [userId, serviceKey, topic || null, meta ? JSON.stringify(meta) : null]
  );
}

export async function countTodayUsage(userId, serviceKey) {
  const res = await query(
    `SELECT COUNT(*)::int AS c
       FROM usage_history
      WHERE user_id = $1 AND service_key = $2
        AND created_at >= date_trunc('day', now())`,
    [userId, serviceKey]
  );
  return res.rows[0].c;
}

export async function recentHistory({ limit = 100 } = {}) {
  const res = await query(
    `SELECT h.*, u.username, u.first_name, s.title AS service_title
       FROM usage_history h
       JOIN users u ON u.id = h.user_id
       JOIN services s ON s.key = h.service_key
      ORDER BY h.created_at DESC
      LIMIT $1`,
    [limit]
  );
  return res.rows;
}

export async function statsByService() {
  const res = await query(
    `SELECT s.key, s.title, COUNT(h.id)::int AS total
       FROM services s
       LEFT JOIN usage_history h ON h.service_key = s.key
      GROUP BY s.key, s.title
      ORDER BY s.key`
  );
  return res.rows;
}
