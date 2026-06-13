import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { config } from '../../config/index.js';
import { signToken, authMiddleware, apiAuth } from './auth.js';
import { countUsers, listUsers } from '../../repositories/userRepository.js';
import { listServices, updateService } from '../../repositories/serviceRepository.js';
import { recentHistory, statsByService } from '../../repositories/usageRepository.js';

export const router = Router();

function validCredentials(username, password) {
  if (username !== config.adminUsername) return false;
  // Parol oddiy matn yoki bcrypt hash bo'lishi mumkin
  if (config.adminPassword.startsWith('$2')) {
    return bcrypt.compareSync(password, config.adminPassword);
  }
  return password === config.adminPassword;
}

// ---- Web (EJS) ----
router.get('/admin/login', (req, res) => {
  res.render('login', { error: null });
});

router.post('/admin/login', (req, res) => {
  const { username, password } = req.body;
  if (!validCredentials(username, password)) {
    return res.status(401).render('login', { error: 'Login yoki parol noto\'g\'ri' });
  }
  const token = signToken({ username, adminId: config.adminId });
  res.cookie('token', token, { httpOnly: true, sameSite: 'lax' });
  res.redirect('/admin');
});

router.get('/admin/logout', (req, res) => {
  res.clearCookie('token');
  res.redirect('/admin/login');
});

router.get('/admin', authMiddleware, async (req, res) => {
  const [users, stats] = await Promise.all([countUsers(), statsByService()]);
  res.render('dashboard', { active: 'dashboard', users, stats });
});

router.get('/admin/users', authMiddleware, async (req, res) => {
  const users = await listUsers({ limit: 100 });
  res.render('users', { active: 'users', users });
});

router.get('/admin/services', authMiddleware, async (req, res) => {
  const services = await listServices();
  res.render('services', { active: 'services', services, saved: req.query.saved === '1' });
});

router.post('/admin/services/:key', authMiddleware, async (req, res) => {
  const { is_paid, price, daily_limit } = req.body;
  await updateService(req.params.key, {
    isPaid: is_paid === 'on',
    price: price !== undefined ? Number(price) : null,
    dailyLimit: daily_limit !== undefined ? Number(daily_limit) : null,
  });
  res.redirect('/admin/services?saved=1');
});

router.get('/admin/history', authMiddleware, async (req, res) => {
  const history = await recentHistory({ limit: 200 });
  res.render('history', { active: 'history', history });
});

// ---- REST API (JSON) ----
router.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (!validCredentials(username, password)) {
    return res.status(401).json({ error: 'invalid credentials' });
  }
  res.json({ token: signToken({ username, adminId: config.adminId }) });
});

router.get('/api/stats', apiAuth, async (req, res) => {
  const [users, stats] = await Promise.all([countUsers(), statsByService()]);
  res.json({ users, stats });
});

router.get('/api/users', apiAuth, async (req, res) => {
  res.json(await listUsers({ limit: 200 }));
});

router.get('/api/services', apiAuth, async (req, res) => {
  res.json(await listServices());
});

router.patch('/api/services/:key', apiAuth, async (req, res) => {
  const updated = await updateService(req.params.key, {
    isPaid: req.body.is_paid,
    price: req.body.price,
    dailyLimit: req.body.daily_limit,
  });
  res.json(updated);
});

router.get('/api/history', apiAuth, async (req, res) => {
  res.json(await recentHistory({ limit: 200 }));
});
