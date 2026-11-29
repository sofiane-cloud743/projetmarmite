import express from 'express';
import { sequelize } from './models/index.js';
import cors from './middlewares/cors.js';
import authRoutes from './routes/auth.js';
import recipeRoutes from './routes/recipes.js';
import ingredientRoutes from './routes/ingredients.js';
import shoppingListRoutes from './routes/shoppingLists.js';
import userRoutes from './routes/users.js';

const app = express();
const PORT = Number(process.env.PORT ?? 3000);
const uptime = Date.now();

app.use(cors);
app.use(express.json());

app.get('/healthz', (req, res) => res.json({ uptime, status: 'OK' }));

app.use('/api/auth', authRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/ingredients', ingredientRoutes);
app.use('/api/shopping-lists', shoppingListRoutes);
app.use('/api/users', userRoutes);

app.use((req, res) => res.status(404).json({ error: 'Route introuvable' }));


app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON invalide' });
  console.error(err);
  res.status(500).json({ error: 'Erreur interne du serveur' });
});

await sequelize.authenticate();
app.listen(PORT, () => console.log(`API sur http://localhost:${PORT}`));
