import { useEffect, useState } from 'react';
import { api, qs } from '../api.js';
import { formatQty } from '../format.js';
import DataTable from '../components/DataTable.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';

function ShoppingListDetail({ id, user, onBack }) {
  const [list, setList] = useState(null);
  const [ingredients, setIngredients] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [item, setItem] = useState({ ingredientId: '', quantity: '' });
  const [recipeId, setRecipeId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/api/shopping-lists/${id}`).then(setList).catch((e) => setError(e.message));
    api('/api/ingredients?limit=100').then((r) => setIngredients(r.data)).catch(() => {});
    api('/api/recipes?limit=100')
      .then((r) => { setRecipes(r.data); if (r.data[0]) setRecipeId(String(r.data[0].id)); })
      .catch(() => {});
  }, [id]);

  async function change(path, options) {
    setError('');
    try {
      setList(await api(`/api/shopping-lists/${id}${path}`, options));
    } catch (e) {
      setError(e.message);
    }
  }

  async function addItem(e) {
    e.preventDefault();
    await change('/items', {
      method: 'POST',
      body: { ingredientId: Number(item.ingredientId), quantity: Number(item.quantity) },
    });
    setItem({ ingredientId: '', quantity: '' });
  }

  if (!list) {
    return (
      <section>
        <button className="btn link" onClick={onBack}>Retour aux listes</button>
        {error ? <p role="alert" className="error">{error}</p> : <p>Chargement…</p>}
      </section>
    );
  }

  const canEdit = list.ownerId === user.id;
  const done = list.items.filter((i) => i.checked).length;

  return (
    <section>
      <button className="btn link" onClick={onBack}>Retour aux listes</button>
      {error && <p role="alert" className="error">{error}</p>}

      <article className="receipt">
        <header>
          <h1>{list.name}</h1>
          {!canEdit && <p className="meta">Liste de {list.owner?.name} (lecture seule)</p>}
        </header>
        {list.items.length === 0 ? (
          <p className="empty">Le ticket est vide. Ajoute un article ou importe une recette.</p>
        ) : (
          <ul className="receipt-items">
            {list.items.map((i) => (
              <li key={i.id} className={i.checked ? 'done' : ''}>
                <label>
                  <input
                    type="checkbox"
                    checked={i.checked}
                    disabled={!canEdit}
                    onChange={() => change(`/items/${i.id}`, { method: 'PUT', body: { checked: !i.checked } })}
                  />
                  <span className="item-name">{i.ingredient.name}</span>
                </label>
                <span className="item-qty">{formatQty(i.quantity)} {i.ingredient.unit}</span>
                {canEdit && (
                  <button
                    className="btn danger-ghost"
                    aria-label={`Retirer ${i.ingredient.name}`}
                    onClick={() => change(`/items/${i.id}`, { method: 'DELETE' })}
                  >
                    Retirer
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        <footer>
          {list.items.length > 0 && <p>{done} sur {list.items.length} dans le panier</p>}
          {canEdit && done > 0 && (
            <button
              type="button"
              className="btn danger-ghost"
              onClick={() => change('/items?checked=true', { method: 'DELETE' })}
            >
              Retirer les articles cochés
            </button>
          )}
        </footer>
      </article>

      {canEdit && (
        <div className="forms-row">
          <form onSubmit={addItem} className="inline-form">
            <label>Ingrédient
              <select value={item.ingredientId} onChange={(e) => setItem({ ...item, ingredientId: e.target.value })} required>
                <option value="">Choisir</option>
                {ingredients.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
              </select>
            </label>
            <label>Quantité
              <input type="number" min="0" step="any" value={item.quantity} onChange={(e) => setItem({ ...item, quantity: e.target.value })} required />
            </label>
            <button className="btn primary">Ajouter l'article</button>
          </form>

          {recipes.length > 0 && (
            <div className="inline-form">
              <label>Importer une recette
                <select value={recipeId} onChange={(e) => setRecipeId(e.target.value)}>
                  {recipes.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
                </select>
              </label>
              <button className="btn ghost" onClick={() => change(`/import-recipe/${recipeId}`, { method: 'POST' })}>
                Importer les ingrédients
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default function ShoppingListsPage({ user }) {
  const [openId, setOpenId] = useState(null);
  const [result, setResult] = useState({ data: [], totalPages: 1 });
  const [page, setPage] = useState(1);
  const [name, setName] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (openId) return undefined;
    let cancelled = false;
    api(`/api/shopping-lists${qs({ page, limit: 8 })}`)
      .then((r) => { if (!cancelled) setResult(r); })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [page, reloadKey, openId]);

  if (openId) return <ShoppingListDetail id={openId} user={user} onBack={() => setOpenId(null)} />;

  async function create(e) {
    e.preventDefault();
    setError('');
    try {
      const created = await api('/api/shopping-lists', { method: 'POST', body: { name } });
      setName('');
      setOpenId(created.id);
    } catch (err) {
      setError(err.message);
    }
  }

  async function confirmDelete() {
    try {
      await api(`/api/shopping-lists/${toDelete.id}`, { method: 'DELETE' });
      if (result.data.length === 1 && page > 1) setPage(page - 1);
      else setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err.message);
    }
    setToDelete(null);
  }

  const columns = [
    { key: 'name', label: 'Liste', render: (l) => <button className="btn link" onClick={() => setOpenId(l.id)}>{l.name}</button> },
    { key: 'itemCount', label: 'Articles' },
  ];
  if (user.role === 'admin') {
    columns.push({ key: 'owner', label: 'Propriétaire', render: (l) => (l.ownerId === user.id ? 'Moi' : l.owner?.name) });
  }

  return (
    <section>
      <h1>Listes de courses</h1>
      <form onSubmit={create} className="inline-form">
        <label>Nom de la nouvelle liste
          <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={120} />
        </label>
        <button className="btn primary">Créer la liste</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
      <DataTable
        caption="Listes de courses"
        columns={columns}
        rows={result.data}
        page={page}
        totalPages={result.totalPages}
        onPageChange={setPage}
        emptyMessage="Aucune liste pour l'instant. Donne un nom à la première ci-dessus."
        renderActions={(l) => (
          <>
            <button className="btn ghost" onClick={() => setOpenId(l.id)}>Ouvrir</button>
            <button className="btn danger-ghost" onClick={() => setToDelete(l)}>Supprimer</button>
          </>
        )}
      />
      <ConfirmModal
        open={Boolean(toDelete)}
        title="Supprimer la liste ?"
        message={toDelete ? `« ${toDelete.name} » et ses articles seront supprimés.` : ''}
        confirmLabel="Supprimer la liste"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}