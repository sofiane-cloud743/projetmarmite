import { DataTypes } from 'sequelize';
import { sequelize } from './db.js';

export const Recipe = sequelize.define('Recipe', {
  title: { type: DataTypes.STRING(120), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
  steps: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
  isPublic: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  prepTime: { type: DataTypes.INTEGER, allowNull: true },
});
