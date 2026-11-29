import { DataTypes } from 'sequelize';
import { sequelize } from './db.js';

export const Ingredient = sequelize.define('Ingredient', {
  name: { type: DataTypes.STRING(80), allowNull: false, unique: true },
  unit: { type: DataTypes.STRING(20), allowNull: false },
});
