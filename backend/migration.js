import bcrypt from 'bcrypt';
import { sequelize, User, Ingredient, Recipe, RecipeIngredient } from './models/index.js';


const reset = process.argv.includes('--reset');
await sequelize.sync({ force: reset });

const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@example.com';
const adminPassword = process.env.ADMIN_PASSWORD ?? 'Admin1234';

const [admin] = await User.findOrCreate({
  where: { email: adminEmail },
  defaults: { name: 'Admin', passwordHash: await bcrypt.hash(adminPassword, 10), role: 'admin' },
});
const [alice] = await User.findOrCreate({
  where: { email: 'alice@example.com' },
  defaults: { name: 'Alice', passwordHash: await bcrypt.hash('Alice1234', 10), role: 'user' },
});
await User.findOrCreate({
  where: { email: 'bob@example.com' },
  defaults: { name: 'Bob', passwordHash: await bcrypt.hash('Bob12345', 10), role: 'user' },
});

const catalog = [
  ['Farine', 'g'], ['Sucre', 'g'], ['Beurre', 'g'], ['Oeuf', 'pièce'], ['Lait', 'ml'],
  ['Tomate', 'pièce'], ['Oignon', 'pièce'], ['Ail', 'gousse'], ['Huile d\'olive', 'ml'],
  ['Spaghetti', 'g'], ['Parmesan', 'g'], ['Basilic', 'feuille'], ['Poulet', 'g'],
  ['Riz', 'g'], ['Crème fraîche', 'ml'], ['Chocolat noir', 'g'], ['Sel', 'g'], ['Poivre', 'g'],
];
const ingredients = {};
for (const [name, unit] of catalog) {
  const [row] = await Ingredient.findOrCreate({ where: { name }, defaults: { unit } });
  ingredients[name] = row;
}

if ((await Recipe.count()) === 0) {
  const pancakes = await Recipe.create({
    title: 'Crêpes maison',
    description: 'La pâte de base, prête en dix minutes.',
    steps: 'Mélanger la farine et le sucre.\nAjouter les oeufs puis le lait peu à peu.\nLaisser reposer 30 minutes, puis cuire à la poêle beurrée.',
    isPublic: true,
    ownerId: alice.id,
  });
  await RecipeIngredient.bulkCreate([
    { recipeId: pancakes.id, ingredientId: ingredients['Farine'].id, quantity: 250 },
    { recipeId: pancakes.id, ingredientId: ingredients['Oeuf'].id, quantity: 3 },
    { recipeId: pancakes.id, ingredientId: ingredients['Lait'].id, quantity: 500 },
    { recipeId: pancakes.id, ingredientId: ingredients['Sucre'].id, quantity: 30 },
  ]);

  const pasta = await Recipe.create({
    title: 'Spaghetti tomate-basilic',
    description: 'Recette privée d\'Alice.',
    steps: 'Faire revenir l\'ail et l\'oignon.\nAjouter les tomates et laisser réduire.\nMélanger aux spaghetti avec le basilic et le parmesan.',
    isPublic: false,
    ownerId: alice.id,
  });
  await RecipeIngredient.bulkCreate([
    { recipeId: pasta.id, ingredientId: ingredients['Spaghetti'].id, quantity: 400 },
    { recipeId: pasta.id, ingredientId: ingredients['Tomate'].id, quantity: 6 },
    { recipeId: pasta.id, ingredientId: ingredients['Ail'].id, quantity: 2 },
    { recipeId: pasta.id, ingredientId: ingredients['Basilic'].id, quantity: 8 },
    { recipeId: pasta.id, ingredientId: ingredients['Parmesan'].id, quantity: 60 },
  ]);
}

console.log('Base prête.');
console.log(`Admin : ${admin.email} / ${adminPassword}`);
console.log('Users : alice@example.com / Alice1234 et bob@example.com / Bob12345');
await sequelize.close();
