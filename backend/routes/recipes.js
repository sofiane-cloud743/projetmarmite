import { Router } from 'express';
import { Op } from 'sequelize';
import { Recipe, RecipeIngredient, Ingredient, User } from '../models/index.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';
import { authenticate } from '../middlewares/auth.js';
import { validateIds } from '../middlewares/validateIds.js';
import { visibleRecipeWhere } from '../utils/access.js';
import { cleanString, isPositiveNumber, likePattern, pageResult, parsePagination } from '../utils/http.js';

const router = Router();
router.use(authenticate);

const ownerInclude = { model: User, as: 'owner', attributes: ['id', 'name'] };
const detailInclude = [
  ownerInclude,
  { model: RecipeIngredient, as: 'items', include: [{ model: Ingredient, as: 'ingredient' }] },
];

const loadRecipe = (id) => Recipe.findByPk(id, { include: detailInclude, order: [[{ model: RecipeIngredient, as: 'items' }, 'id', 'ASC']] });


async function readBody(body = {}) {
  const title = cleanString(body.title);
  if (title.length < 2 || title.length > 120) return { error: 'Titre : 2 à 120 caractères' };
  if (body.description !== undefined && typeof body.description !== 'string') return { error: 'Description invalide' };
  if (body.steps !== undefined && typeof body.steps !== 'string') return { error: 'Étapes invalides' };
  if (body.isPublic !== undefined && typeof body.isPublic !== 'boolean') return { error: 'isPublic doit être un booléen' };

  let prepTime = null;
  if (body.prepTime !== undefined && body.prepTime !== null && body.prepTime !== '') {
    const parsedPrepTime =
      typeof body.prepTime === 'number'
        ? body.prepTime
        : typeof body.prepTime === 'string' && body.prepTime.trim() !== ''
          ? Number(body.prepTime)
          : NaN;

    if (!Number.isInteger(parsedPrepTime) || parsedPrepTime <= 0) {
      return { error: 'prepTime doit être un entier supérieur à 0' };
    }
    prepTime = parsedPrepTime;
  }

  const list = body.ingredients ?? [];
  if (!Array.isArray(list)) return { error: 'ingredients doit être un tableau' };

  const items = [];
  for (const entry of list) {
    if (!Number.isInteger(entry?.ingredientId) || !isPositiveNumber(entry?.quantity)) {
      return { error: 'Chaque ingrédient demande un ingredientId entier et une quantity > 0' };
    }
    items.push({ ingredientId: entry.ingredientId, quantity: entry.quantity });
  }
  const ids = items.map((i) => i.ingredientId);
  if (new Set(ids).size !== ids.length) return { error: 'Ingrédient en double' };
  if (ids.length && (await Ingredient.count({ where: { id: ids } })) !== ids.length) {
    return { error: 'Ingrédient inconnu' };
  }
  return {
    values: {
      title,
      description: body.description ?? '',
      steps: body.steps ?? '',
      isPublic: body.isPublic ?? false,
      prepTime,
    },
    items,
  };
}


router.get('/', asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query);
  if (!pagination) return res.status(422).json({ error: 'page ou limit invalide' });
  const search = cleanString(req.query.search);

  const conditions = [visibleRecipeWhere(req.user)];
  if (search) conditions.push({ title: { [Op.iLike]: likePattern(search) } });
  if (req.query.mine === 'true') conditions.push({ ownerId: req.user.id });

  const { rows, count } = await Recipe.findAndCountAll({
    where: { [Op.and]: conditions },
    include: [ownerInclude],
    order: [['createdAt', 'DESC']],
    limit: pagination.limit,
    offset: pagination.offset,
  });
  res.json(pageResult(rows, count, pagination));
}));

router.post('/', asyncHandler(async (req, res) => {
  const { error, values, items } = await readBody(req.body);
  if (error) return res.status(422).json({ error });
  // ownerId vient du token, JAMAIS du body
  const recipe = await Recipe.create({ ...values, ownerId: req.user.id });
  await RecipeIngredient.bulkCreate(items.map((i) => ({ ...i, recipeId: recipe.id })));
  res.status(201).json(await loadRecipe(recipe.id));
}));


async function findVisible(req, res) {
  const recipe = await Recipe.findOne({ where: { id: req.params.id, ...visibleRecipeWhere(req.user) } });
  if (!recipe) res.status(404).json({ error: 'Recette introuvable' });
  return recipe;
}

router.get('/:id', validateIds('id'), asyncHandler(async (req, res) => {
  const recipe = await findVisible(req, res);
  if (!recipe) return;
  res.json(await loadRecipe(recipe.id));
}));


router.put('/:id', validateIds('id'), asyncHandler(async (req, res) => {
  const recipe = await findVisible(req, res);
  if (!recipe) return;
  if (recipe.ownerId !== req.user.id) {
    return res.status(403).json({ error: 'Seul le propriétaire peut modifier cette recette' });
  }
  const { error, values, items } = await readBody(req.body);
  if (error) return res.status(422).json({ error });
  await recipe.update(values);
  await RecipeIngredient.destroy({ where: { recipeId: recipe.id } });
  await RecipeIngredient.bulkCreate(items.map((i) => ({ ...i, recipeId: recipe.id })));
  res.json(await loadRecipe(recipe.id));
}));


router.delete('/:id', validateIds('id'), asyncHandler(async (req, res) => {
  const recipe = await findVisible(req, res);
  if (!recipe) return;
  if (recipe.ownerId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Suppression réservée au propriétaire ou à un admin' });
  }
  await recipe.destroy();
  res.status(204).end();
}));

export default router;