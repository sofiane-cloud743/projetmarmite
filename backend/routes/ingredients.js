import { Router } from 'express';
import { Op } from 'sequelize';
import { Ingredient } from '../models/index.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';
import { authenticate, requireAdmin } from '../middlewares/auth.js';
import { validateIds } from '../middlewares/validateIds.js';
import { cleanString, likePattern, pageResult, parsePagination } from '../utils/http.js';

const router = Router();
router.use(authenticate);

function readBody(body = {}) {
  const name = cleanString(body.name);
  const unit = cleanString(body.unit);
  if (name.length < 2 || name.length > 80) return { error: 'Nom : 2 à 80 caractères' };
  if (unit.length < 1 || unit.length > 20) return { error: 'Unité : 1 à 20 caractères' };
  return { values: { name, unit } };
}


router.get('/', asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query);
  if (!pagination) return res.status(422).json({ error: 'page ou limit invalide' });
  const search = cleanString(req.query.search);
  const where = search ? { name: { [Op.iLike]: likePattern(search) } } : {};
  const { rows, count } = await Ingredient.findAndCountAll({
    where,
    order: [['name', 'ASC']],
    limit: pagination.limit,
    offset: pagination.offset,
  });
  res.json(pageResult(rows, count, pagination));
}));


router.post('/', requireAdmin, asyncHandler(async (req, res) => {
  const { error, values } = readBody(req.body);
  if (error) return res.status(422).json({ error });
  if (await Ingredient.findOne({ where: { name: values.name } })) {
    return res.status(409).json({ error: 'Cet ingrédient existe déjà' });
  }
  res.status(201).json(await Ingredient.create(values));
}));

router.put('/:id', requireAdmin, validateIds('id'), asyncHandler(async (req, res) => {
  const ingredient = await Ingredient.findByPk(req.params.id);
  if (!ingredient) return res.status(404).json({ error: 'Ingrédient introuvable' });
  const { error, values } = readBody(req.body);
  if (error) return res.status(422).json({ error });
  const clash = await Ingredient.findOne({ where: { name: values.name, id: { [Op.ne]: ingredient.id } } });
  if (clash) return res.status(409).json({ error: 'Cet ingrédient existe déjà' });
  res.json(await ingredient.update(values));
}));

router.delete('/:id', requireAdmin, validateIds('id'), asyncHandler(async (req, res) => {
  const ingredient = await Ingredient.findByPk(req.params.id);
  if (!ingredient) return res.status(404).json({ error: 'Ingrédient introuvable' });
  try {
    await ingredient.destroy();
  } catch (err) {
    if (err.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(409).json({ error: 'Ingrédient utilisé dans des recettes ou des listes' });
    }
    throw err;
  }
  res.status(204).end();
}));

export default router;
