import { useEffect, useState } from 'react';
import { api } from '../api.js';

const EMPTY = { title: '', description: '', prepTime: '', steps: '', isPublic: false };

export default function RecipeForm({ id, onCancel, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [rows, setRows] = useState([{ ingredientId: '', quantity: '' }]);
  const [ingredients, setIngredients] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/api/ingredients?limit=100').then((r) => setIngredients(r.data)).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!id) return;
    api(`/api/recipes/${id}`)
      .then((r) => {
        setForm({
          title: r.title,
          description: r.description,
          prepTime: r.prepTime ?? '',
          steps: r.steps,
          isPublic: r.isPublic,
        });
        setRows(
          r.items.length
            ? r.items.map((i) => ({ ingredientId: String(i.ingredientId), quantity: String(i.quantity) }))
            : [{ ingredientId: '', quantity: '' }]
        );
      })
      .catch((e) => setError(e.message));
  }, [id]);

  const setRow = (index, field, value) =>
    setRows(rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const body = {
      ...form,
      prepTime: form.prepTime === '' ? null : Number(form.prepTime),
      ingredients: rows
        .filter((r) => r.ingredientId !== '')
        .map((r) => ({ ingredientId: Number(r.ingredientId), quantity: Number(r.quantity) })),
    };
    try {
      const saved = await api(id ? `/api/recipes/${id}` : '/api/recipes', {
        method: id ? 'PUT' : 'POST',
        body,
      });
      onSaved(saved.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>{id ? 'Modifier la recette' : 'Nouvelle recette'}</h1>
      <form onSubmit={submit} className="stack wide">
        <label>Titre
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={2} maxLength={120} />
        </label>
        <label>Description
          <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </label>
        <label>Temps de préparation (min)
          <input
            type="number"
            min="1"
            step="1"
            value={form.prepTime}
            onChange={(e) => setForm({ ...form, prepTime: e.target.value })}
          />
        </label>

        <fieldset>
          <legend>Ingrédients</legend>
          {rows.map((row, index) => (
            <div className="ingredient-row" key={index}>
              <select
                aria-label={`Ingrédient ${index + 1}`}
                value={row.ingredientId}
                onChange={(e) => setRow(index, 'ingredientId', e.target.value)}
              >
                <option value="">Choisir un ingrédient</option>
                {ingredients.map((i) => (
                  <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>
                ))}
              </select>
              <input
                type="number"
                min="0"
                step="any"
                aria-label={`Quantité ${index + 1}`}
                placeholder="Quantité"
                value={row.quantity}
                onChange={(e) => setRow(index, 'quantity', e.target.value)}
              />
              <button
                type="button"
                className="btn danger-ghost"
                onClick={() => setRows(rows.filter((_, i) => i !== index))}
              >
                Retirer
              </button>
            </div>
          ))}
          <button type="button" className="btn ghost" onClick={() => setRows([...rows, { ingredientId: '', quantity: '' }])}>
            Ajouter un ingrédient
          </button>
        </fieldset>

        <label>Préparation (une étape par ligne)
          <textarea rows={6} value={form.steps} onChange={(e) => setForm({ ...form, steps: e.target.value })} />
        </label>
        <label className="check">
          <input type="checkbox" checked={form.isPublic} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} />
          Recette publique (visible par tous les utilisateurs)
        </label>

        {error && <p role="alert" className="error">{error}</p>}
        <div className="button-row">
          <button className="btn primary" disabled={busy}>Enregistrer la recette</button>
          <button type="button" className="btn ghost" onClick={onCancel}>Annuler</button>
        </div>
      </form>
    </section>
  );
}