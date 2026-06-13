import jwt from 'jsonwebtoken';
import { config } from '../../config/index.js';

export function signToken(payload) {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: '12h' });
}

export function authMiddleware(req, res, next) {
  const token = req.cookies?.token;
  if (!token) return res.redirect('/admin/login');
  try {
    req.admin = jwt.verify(token, config.jwtSecret);
    next();
  } catch {
    res.clearCookie('token');
    res.redirect('/admin/login');
  }
}

// REST API uchun (Bearer token)
export function apiAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'unauthorized' });
  try {
    req.admin = jwt.verify(token, config.jwtSecret);
    next();
  } catch {
    res.status(401).json({ error: 'invalid token' });
  }
}
