import { DataTypes } from 'sequelize';
import { sequelize } from './db.js';


export const RecipeIngredient = sequelize.define('RecipeIngredient', {
  quantity: { type: DataTypes.FLOAT, allowNull: false },
});
