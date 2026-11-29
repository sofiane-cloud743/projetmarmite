import { useEffect, useState } from 'react';
import { api, qs } from '../api.js';
import DataTable from '../components/DataTable.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import RecipeView from './RecipeView.jsx';
import RecipeForm from './RecipeForm.jsx';

function RecipeList({ user, onOpen, onCreate, onEdit }) {
  const [result, setResult] = useState({ data: [], page: 1, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [mine, setMine] = useState(false);
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api(`/api/recipes${qs({ page, limit: 8, search, mine })}`)
      .then((r) => { if (!cancelled) { setResult(r); setError(''); } })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [page, search, mine, reloadKey]);

  async function confirmDelete() {
    try {
      await api(`/api/recipes/${toDelete.id}`, { method: 'DELETE' });
      if (result.data.length === 1 && page > 1) setPage(page - 1);
      else setReloadKey((k) => k + 1);
    } catch (e) {
      setError(e.message);
    }
    setToDelete(null);
  }

  const columns = [
    { key: 'title', label: 'Recette', render: (r) => <button className="btn link" onClick={() => onOpen(r.id)}>{r.title}</button> },
    { key: 'owner', label: 'Auteur', render: (r) => (r.ownerId === user.id ? 'Moi' : r.owner?.name) },
    { key: 'isPublic', label: 'Partage', render: (r) => (r.isPublic ? 'Publique' : 'Privée') },
  ];

  return (
    <section>
      <div className="page-head">
        <h1>Recettes</h1>
        <button className="btn primary" onClick={onCreate}>Nouvelle recette</button>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={mine}
          onChange={(e) => { setMine(e.target.checked); setPage(1); }}
        />
        Seulement mes recettes
      </label>
      {error && <p role="alert" className="error">{error}</p>}
      <DataTable
        caption="Liste des recettes"
        columns={columns}
        rows={result.data}
        page={page}
        totalPages={result.totalPages}
        onPageChange={setPage}
        search={search}
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        searchPlaceholder="Rechercher une recette"
        emptyMessage="Aucune recette. Crée la première avec « Nouvelle recette »."
        renderActions={(r) => (
          <>
            <button className="btn ghost" onClick={() => onOpen(r.id)}>Ouvrir</button>
            {r.ownerId === user.id && (
              <button className="btn ghost" onClick={() => onEdit(r.id)}>Modifier</button>
            )}
            {(r.ownerId === user.id || user.role === 'admin') && (
              <button className="btn danger-ghost" onClick={() => setToDelete(r)}>Supprimer</button>
            )}
          </>
        )}
      />
      <ConfirmModal
        open={Boolean(toDelete)}
        title="Supprimer la recette ?"
        message={toDelete ? `« ${toDelete.title} » sera supprimée définitivement.` : ''}
        confirmLabel="Supprimer la recette"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}

export default function RecipesPage({ user }) {
  const [mode, setMode] = useState({ name: 'list' });
  const toList = () => setMode({ name: 'list' });

  if (mode.name === 'view') {
    return (
      <RecipeView
        id={mode.id}
        user={user}
        onBack={toList}
        onEdit={() => setMode({ name: 'edit', id: mode.id })}
      />
    );
  }
  if (mode.name === 'edit') {
    return (
      <RecipeForm
        id={mode.id}
        onCancel={() => (mode.id ? setMode({ name: 'view', id: mode.id }) : toList())}
        onSaved={(savedId) => setMode({ name: 'view', id: savedId })}
      />
    );
  }
  return (
    <RecipeList
      user={user}
      onOpen={(id) => setMode({ name: 'view', id })}
      onCreate={() => setMode({ name: 'edit', id: null })}
      onEdit={(id) => setMode({ name: 'edit', id })}
    />
  );
}
