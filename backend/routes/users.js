import { Router } from 'express';
import { Op } from 'sequelize';
import { User } from '../models/index.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';
import { authenticate, requireAdmin } from '../middlewares/auth.js';
import { validateIds } from '../middlewares/validateIds.js';
import { cleanString, likePattern, pageResult, parsePagination } from '../utils/http.js';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/', asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query);
  if (!pagination) return res.status(422).json({ error: 'page ou limit invalide' });
  const search = cleanString(req.query.search);
  const where = search
    ? { [Op.or]: [{ email: { [Op.iLike]: likePattern(search) } }, { name: { [Op.iLike]: likePattern(search) } }] }
    : {};
  const { rows, count } = await User.findAndCountAll({
    where,
    order: [['id', 'ASC']],
    limit: pagination.limit,
    offset: pagination.offset,
  });
  res.json(pageResult(rows, count, pagination));
}));

router.put('/:id/role', validateIds('id'), asyncHandler(async (req, res) => {
  const role = req.body?.role;
  if (role !== 'user' && role !== 'admin') return res.status(422).json({ error: 'role : user ou admin' });
  const user = await User.findByPk(req.params.id);
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });
  if (user.id === req.user.id) return res.status(400).json({ error: 'Impossible de changer son propre rôle' });
  res.json(await user.update({ role }));
}));

router.delete('/:id', validateIds('id'), asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.params.id);
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });
  if (user.id === req.user.id) return res.status(400).json({ error: 'Impossible de supprimer son propre compte' });
  await user.destroy();
  res.status(204).end();
}));

export default router;
