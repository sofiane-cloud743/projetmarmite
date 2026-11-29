import { sequelize } from './db.js';
import { User } from './User.js';
import { Recipe } from './Recipe.js';
import { Ingredient } from './Ingredient.js';
import { RecipeIngredient } from './RecipeIngredient.js';
import { ShoppingList } from './ShoppingList.js';
import { ShoppingListItem } from './ShoppingListItem.js';

User.hasMany(Recipe, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });
Recipe.belongsTo(User, { as: 'owner', foreignKey: 'ownerId' });

User.hasMany(ShoppingList, { foreignKey: { name: 'ownerId', allowNull: false }, onDelete: 'CASCADE' });
ShoppingList.belongsTo(User, { as: 'owner', foreignKey: 'ownerId' });


Recipe.hasMany(RecipeIngredient, { as: 'items', foreignKey: { name: 'recipeId', allowNull: false }, onDelete: 'CASCADE' });
RecipeIngredient.belongsTo(Recipe, { foreignKey: 'recipeId' });
Ingredient.hasMany(RecipeIngredient, { foreignKey: { name: 'ingredientId', allowNull: false }, onDelete: 'RESTRICT' });
RecipeIngredient.belongsTo(Ingredient, { as: 'ingredient', foreignKey: 'ingredientId' });


ShoppingList.hasMany(ShoppingListItem, { as: 'items', foreignKey: { name: 'shoppingListId', allowNull: false }, onDelete: 'CASCADE' });
ShoppingListItem.belongsTo(ShoppingList, { foreignKey: 'shoppingListId' });
Ingredient.hasMany(ShoppingListItem, { foreignKey: { name: 'ingredientId', allowNull: false }, onDelete: 'RESTRICT' });
ShoppingListItem.belongsTo(Ingredient, { as: 'ingredient', foreignKey: 'ingredientId' });

export { sequelize, User, Recipe, Ingredient, RecipeIngredient, ShoppingList, ShoppingListItem };
