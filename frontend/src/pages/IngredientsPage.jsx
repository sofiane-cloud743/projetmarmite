import { useEffect, useState } from 'react';
import { api, qs } from '../api.js';
import DataTable from '../components/DataTable.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';

const EMPTY = { name: '', unit: '' };

export default function IngredientsPage({ user }) {
  const isAdmin = user.role === 'admin';
  const [result, setResult] = useState({ data: [], totalPages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api(`/api/ingredients${qs({ page, limit: 10, search })}`)
      .then((r) => { if (!cancelled) setResult(r); })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [page, search, reloadKey]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      await api(editingId ? `/api/ingredients/${editingId}` : '/api/ingredients', {
        method: editingId ? 'PUT' : 'POST',
        body: form,
      });
      setForm(EMPTY);
      setEditingId(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  async function confirmDelete() {
    try {
      await api(`/api/ingredients/${toDelete.id}`, { method: 'DELETE' });
      setError('');
      if (result.data.length === 1 && page > 1) setPage(page - 1);
      else setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err.message);
    }
    setToDelete(null);
  }

  return (
    <section>
      <h1>Ingrédients</h1>
      <p className="lead">
        {isAdmin
          ? 'Le catalogue commun : chaque recette et chaque liste y puise.'
          : 'Le catalogue commun. Seuls les administrateurs peuvent le modifier.'}
      </p>

      {isAdmin && (
        <form onSubmit={submit} className="inline-form">
          <label>Nom
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} />
          </label>
          <label>Unité
            <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} required maxLength={20} placeholder="g, ml, pièce…" />
          </label>
          <button className="btn primary">{editingId ? "Enregistrer l'ingrédient" : "Ajouter l'ingrédient"}</button>
          {editingId && (
            <button type="button" className="btn ghost" onClick={() => { setEditingId(null); setForm(EMPTY); }}>
              Annuler
            </button>
          )}
        </form>
      )}

      {error && <p role="alert" className="error">{error}</p>}

      <DataTable
        caption="Catalogue d'ingrédients"
        columns={[{ key: 'name', label: 'Ingrédient' }, { key: 'unit', label: 'Unité' }]}
        rows={result.data}
        page={page}
        totalPages={result.totalPages}
        onPageChange={setPage}
        search={search}
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        searchPlaceholder="Rechercher un ingrédient"
        emptyMessage="Aucun ingrédient ne correspond."
        renderActions={isAdmin ? (row) => (
          <>
            <button className="btn ghost" onClick={() => { setEditingId(row.id); setForm({ name: row.name, unit: row.unit }); }}>
              Modifier
            </button>
            <button className="btn danger-ghost" onClick={() => setToDelete(row)}>Supprimer</button>
          </>
        ) : undefined}
      />

      <ConfirmModal
        open={Boolean(toDelete)}
        title="Supprimer l'ingrédient ?"
        message={toDelete ? `« ${toDelete.name} » sera retiré du catalogue.` : ''}
        confirmLabel="Supprimer l'ingrédient"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
