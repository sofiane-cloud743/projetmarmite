import { DataTypes } from 'sequelize';
import { sequelize } from './db.js';

export const User = sequelize.define(
  'User',
  {
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    name: { type: DataTypes.STRING, allowNull: false },
    passwordHash: { type: DataTypes.STRING, allowNull: false },
    role: {
      type: DataTypes.ENUM('user', 'admin'),
      allowNull: false,
      defaultValue: 'user',
    },
  },
  {
    
    defaultScope: { attributes: { exclude: ['passwordHash'] } },
    
    scopes: { withPassword: {} },
  }
);
