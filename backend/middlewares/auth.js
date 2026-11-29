import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { asyncHandler } from './asyncHandler.js';

const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-secret-change-me';

export const signToken = (user) => jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '2h' });


export const authenticate = asyncHandler(async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Authentification requise' });
  }
  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Token invalide ou expiré' });
  }
  const user = await User.findByPk(payload.id);
  if (!user) return res.status(401).json({ error: 'Utilisateur inconnu' });
  req.user = { id: user.id, role: user.role, name: user.name };
  next();
});

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Réservé aux administrateurs' });
  }
  next();
}
