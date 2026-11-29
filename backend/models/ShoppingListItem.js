import { DataTypes } from 'sequelize';
import { sequelize } from './db.js';

export const ShoppingListItem = sequelize.define('ShoppingListItem', {
  quantity: { type: DataTypes.FLOAT, allowNull: false },
  checked: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
});
