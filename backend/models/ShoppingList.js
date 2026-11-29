import { DataTypes } from 'sequelize';
import { sequelize } from './db.js';

export const ShoppingList = sequelize.define('ShoppingList', {
  name: { type: DataTypes.STRING(120), allowNull: false },
});
