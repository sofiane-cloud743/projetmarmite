import { Router } from 'express';
import bcrypt from 'bcrypt';
import { User } from '../models/index.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';
import { authenticate, signToken } from '../middlewares/auth.js';
import { cleanString } from '../utils/http.js';

const router = Router();
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const publicUser = (u) => ({ id: u.id, email: u.email, name: u.name, role: u.role });


router.post('/register', asyncHandler(async (req, res) => {
  const body = req.body ?? {};
  const email = cleanString(body.email).toLowerCase();
  const name = cleanString(body.name);
  const password = typeof body.password === 'string' ? body.password : '';

  if (!EMAIL_RE.test(email)) return res.status(422).json({ error: 'Email invalide' });
  if (name.length < 2 || name.length > 60) return res.status(422).json({ error: 'Nom : 2 à 60 caractères' });
  if (password.length < 8) return res.status(422).json({ error: 'Mot de passe : 8 caractères minimum' });

  if (await User.findOne({ where: { email } })) {
    return res.status(409).json({ error: 'Cet email est déjà utilisé' });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ email, name, passwordHash, role: 'user' });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
}));


router.post('/login', asyncHandler(async (req, res) => {
  const body = req.body ?? {};
  const email = cleanString(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  const user = await User.scope('withPassword').findOne({ where: { email } });
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  
  if (!ok) return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
  res.json({ token: signToken(user), user: publicUser(user) });
}));


router.get('/me', authenticate, asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.user.id);
  res.json(publicUser(user));
}));

export default router;
