import { query } from '../infrastructure/db/pool.js';

export async function upsertUser({ id, username, firstName, referredBy }) {
  const existing = await query('SELECT id FROM users WHERE id = $1', [id]);
  if (existing.rowCount > 0) {
    await query(
      'UPDATE users SET username = $2, first_name = $3 WHERE id = $1',
      [id, username || null, firstName || null]
    );
    return { isNew: false };
  }

  // Yangi foydalanuvchi. Referral hisobga olinadi (o'z-o'ziga emas).
  const validRef = referredBy && Number(referredBy) !== Number(id) ? Number(referredBy) : null;
  await query(
    'INSERT INTO users (id, username, first_name, referred_by) VALUES ($1, $2, $3, $4)',
    [id, username || null, firstName || null, validRef]
  );
  if (validRef) {
    await query('UPDATE users SET referral_count = referral_count + 1 WHERE id = $1', [validRef]);
  }
  return { isNew: true };
}

export async function getUser(id) {
  const res = await query('SELECT * FROM users WHERE id = $1', [id]);
  return res.rows[0] || null;
}

export async function countUsers() {
  const res = await query('SELECT COUNT(*)::int AS c FROM users');
  return res.rows[0].c;
}

export async function listUsers({ limit = 50, offset = 0 } = {}) {
  const res = await query(
    'SELECT * FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2',
    [limit, offset]
  );
  return res.rows;
}
