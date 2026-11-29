import { Op } from 'sequelize';

// Recettes visibles : les miennes + les publiques (l'admin voit tout)
export function visibleRecipeWhere(user) {
  if (user.role === 'admin') return {};
  return { [Op.or]: [{ ownerId: user.id }, { isPublic: true }] };
}
