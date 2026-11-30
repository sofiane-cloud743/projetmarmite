import { Router } from 'express';
import { Op } from 'sequelize';
import { ShoppingList, ShoppingListItem, Ingredient, Recipe, RecipeIngredient, User } from '../models/index.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';
import { authenticate } from '../middlewares/auth.js';
import { validateIds } from '../middlewares/validateIds.js';
import { visibleRecipeWhere } from '../utils/access.js';
import { cleanString, isPositiveNumber, pageResult, parsePagination } from '../utils/http.js';

const router = Router();
router.use(authenticate);

const ownerInclude = { model: User, as: 'owner', attributes: ['id', 'name'] };

const loadList = (id) =>
  ShoppingList.findByPk(id, {
    include: [ownerInclude, { model: ShoppingListItem, as: 'items', include: [{ model: Ingredient, as: 'ingredient' }] }],
    order: [[{ model: ShoppingListItem, as: 'items' }, 'id', 'ASC']],
  });

async function findList(req, res, { write = false } = {}) {
  const list = await ShoppingList.findByPk(req.params.id);
  const isOwner = list && list.ownerId === req.user.id;
  const isAdmin = req.user.role === 'admin';
  if (!list || (!isOwner && !isAdmin)) {
    res.status(404).json({ error: 'Liste introuvable' });
    return null;
  }
  if (write && !isOwner) {
    res.status(403).json({ error: 'Modification réservée au propriétaire' });
    return null;
  }
  return list;
}

async function addToList(listId, ingredientId, quantity) {
  const existing = await ShoppingListItem.findOne({ where: { shoppingListId: listId, ingredientId } });
  if (existing) return existing.update({ quantity: existing.quantity + quantity });
  return ShoppingListItem.create({ shoppingListId: listId, ingredientId, quantity });
}

router.get('/', asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query);
  if (!pagination) return res.status(422).json({ error: 'page ou limit invalide' });
  const onlyMine = req.user.role !== 'admin' || req.query.mine === 'true';
  const { rows, count } = await ShoppingList.findAndCountAll({
    where: onlyMine ? { ownerId: req.user.id } : {},
    include: [ownerInclude],
    order: [['createdAt', 'DESC']],
    limit: pagination.limit,
    offset: pagination.offset,
  });
  const counts = rows.length
    ? await ShoppingListItem.count({ where: { shoppingListId: rows.map((r) => r.id) }, group: ['shoppingListId'] })
    : [];
  const byList = new Map(counts.map((c) => [c.shoppingListId, Number(c.count)]));
  const data = rows.map((r) => ({ ...r.toJSON(), itemCount: byList.get(r.id) ?? 0 }));
  res.json(pageResult(data, count, pagination));
}));

router.post('/', asyncHandler(async (req, res) => {
  const name = cleanString(req.body?.name);
  if (name.length < 2 || name.length > 120) return res.status(422).json({ error: 'Nom : 2 à 120 caractères' });
  const list = await ShoppingList.create({ name, ownerId: req.user.id });
  res.status(201).json(await loadList(list.id));
}));

router.get('/:id', validateIds('id'), asyncHandler(async (req, res) => {
  const list = await findList(req, res);
  if (!list) return;
  res.json(await loadList(list.id));
}));

router.put('/:id', validateIds('id'), asyncHandler(async (req, res) => {
  const list = await findList(req, res, { write: true });
  if (!list) return;
  const name = cleanString(req.body?.name);
  if (name.length < 2 || name.length > 120) return res.status(422).json({ error: 'Nom : 2 à 120 caractères' });
  await list.update({ name });
  res.json(await loadList(list.id));
}));

router.delete('/:id', validateIds('id'), asyncHandler(async (req, res) => {
  const list = await findList(req, res);
  if (!list) return;
  await list.destroy();
  res.status(204).end();
}));

router.post('/:id/items', validateIds('id'), asyncHandler(async (req, res) => {
  const list = await findList(req, res, { write: true });
  if (!list) return;
  const { ingredientId, quantity } = req.body ?? {};
  if (!Number.isInteger(ingredientId) || !isPositiveNumber(quantity)) {
    return res.status(422).json({ error: 'ingredientId (entier) et quantity (> 0) requis' });
  }
  if (!(await Ingredient.findByPk(ingredientId))) return res.status(404).json({ error: 'Ingrédient introuvable' });
  await addToList(list.id, ingredientId, quantity);
  res.status(201).json(await loadList(list.id));
}));

router.delete('/:id/items', validateIds('id'), asyncHandler(async (req, res) => {
  if (req.query.checked !== 'true') {
    return res.status(422).json({ error: 'Le paramètre query checked=true est requis' });
  }
  const list = await findList(req, res, { write: true });
  if (!list) return;
  await ShoppingListItem.destroy({ where: { shoppingListId: list.id, checked: true } });
  res.json(await loadList(list.id));
}));

router.put('/:id/items/:itemId', validateIds('id', 'itemId'), asyncHandler(async (req, res) => {
  const list = await findList(req, res, { write: true });
  if (!list) return;
  const item = await ShoppingListItem.findOne({ where: { id: req.params.itemId, shoppingListId: list.id } });
  if (!item) return res.status(404).json({ error: 'Article introuvable' });
  const { quantity, checked } = req.body ?? {};
  const changes = {};
  if (quantity !== undefined) {
    if (!isPositiveNumber(quantity)) return res.status(422).json({ error: 'quantity doit être > 0' });
    changes.quantity = quantity;
  }
  if (checked !== undefined) {
    if (typeof checked !== 'boolean') return res.status(422).json({ error: 'checked doit être un booléen' });
    changes.checked = checked;
  }
  await item.update(changes);
  res.json(await loadList(list.id));
}));

router.delete('/:id/items/:itemId', validateIds('id', 'itemId'), asyncHandler(async (req, res) => {
  const list = await findList(req, res, { write: true });
  if (!list) return;
  const deleted = await ShoppingListItem.destroy({ where: { id: req.params.itemId, shoppingListId: list.id } });
  if (!deleted) return res.status(404).json({ error: 'Article introuvable' });
  res.json(await loadList(list.id));
}));

router.post('/:id/import-recipe/:recipeId', validateIds('id', 'recipeId'), asyncHandler(async (req, res) => {
  const list = await findList(req, res, { write: true });
  if (!list) return;
  const recipe = await Recipe.findOne({ where: { id: req.params.recipeId, ...visibleRecipeWhere(req.user) } });
  if (!recipe) return res.status(404).json({ error: 'Recette introuvable' });
  const items = await RecipeIngredient.findAll({ where: { recipeId: recipe.id } });
  for (const item of items) await addToList(list.id, item.ingredientId, item.quantity);
  res.json(await loadList(list.id));
}));

export default router;