export const formatQty = (n) => String(Math.round(n * 100) / 100);

export const formatItem = (item) =>
  `${formatQty(item.quantity)} ${item.ingredient.unit} ${item.ingredient.name}`;
