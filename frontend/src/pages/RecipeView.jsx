import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatItem } from '../format.js';
import ConfirmModal from '../components/ConfirmModal.jsx';

export default function RecipeView({ id, user, onBack, onEdit }) {
  const [recipe, setRecipe] = useState(null);
  const [lists, setLists] = useState([]);
  const [listId, setListId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    api(`/api/recipes/${id}`).then(setRecipe).catch((e) => setError(e.message));
    api('/api/shopping-lists?mine=true&limit=100')
      .then((r) => { setLists(r.data); if (r.data[0]) setListId(String(r.data[0].id)); })
      .catch(() => {});
  }, [id]);

  async function addToList() {
    setMessage('');
    setError('');
    try {
      await api(`/api/shopping-lists/${listId}/import-recipe/${id}`, { method: 'POST' });
      const list = lists.find((l) => String(l.id) === listId);
      setMessage(`Ingrédients ajoutés à « ${list.name} ».`);
    } catch (e) {
      setError(e.message);
    }
  }

  async function remove() {
    try {
      await api(`/api/recipes/${id}`, { method: 'DELETE' });
      onBack();
    } catch (e) {
      setError(e.message);
      setConfirming(false);
    }
  }

  if (!recipe) {
    return (
      <section>
        <button className="btn link" onClick={onBack}>Retour aux recettes</button>
        {error ? <p role="alert" className="error">{error}</p> : <p>Chargement…</p>}
      </section>
    );
  }

  const isOwner = recipe.ownerId === user.id;
  const steps = recipe.steps.split('\n').map((s) => s.trim()).filter(Boolean);

  return (
    <section className="recipe">
      <button className="btn link" onClick={onBack}>Retour aux recettes</button>
      <h1>{recipe.title}</h1>
      {recipe.prepTime != null && (
        <p className="meta">Temps de préparation : {recipe.prepTime} min</p>
      )}
      <p className="meta">
        Par {isOwner ? 'moi' : recipe.owner?.name} – recette {recipe.isPublic ? 'publique' : 'privée'}
      </p>
      {recipe.description && <p className="lead">{recipe.description}</p>}

      <div className="recipe-body">
        <div>
          <h2>Ingrédients</h2>
          {recipe.items.length === 0 ? (
            <p className="empty">Aucun ingrédient renseigné.</p>
          ) : (
            <ul className="plain">
              {recipe.items.map((item) => <li key={item.id}>{formatItem(item)}</li>)}
            </ul>
          )}
        </div>
        <div>
          <h2>Préparation</h2>
          {steps.length === 0 ? (
            <p className="empty">Aucune étape renseignée.</p>
          ) : (
            <ol>{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
          )}
        </div>
      </div>

      {lists.length > 0 && (
        <div className="inline-form">
          <label>Ajouter les ingrédients à une liste
            <select value={listId} onChange={(e) => setListId(e.target.value)}>
              {lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
          <button className="btn primary" onClick={addToList}>Ajouter à la liste</button>
        </div>
      )}
      {lists.length === 0 && (
        <p className="meta">Crée une liste de courses pour y envoyer les ingrédients de cette recette.</p>
      )}

      {message && <p role="status" className="success">{message}</p>}
      {error && <p role="alert" className="error">{error}</p>}

      <div className="button-row">
        {isOwner && <button className="btn ghost" onClick={onEdit}>Modifier la recette</button>}
        {(isOwner || user.role === 'admin') && (
          <button className="btn danger-ghost" onClick={() => setConfirming(true)}>Supprimer la recette</button>
        )}
      </div>

      <ConfirmModal
        open={confirming}
        title="Supprimer la recette ?"
        message={`« ${recipe.title} » sera supprimée définitivement.`}
        confirmLabel="Supprimer la recette"
        danger
        onConfirm={remove}
        onCancel={() => setConfirming(false)}
      />
    </section>
  );
}