import { useEffect, useState } from 'react';
import { api, qs } from '../api.js';
import DataTable from '../components/DataTable.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';


export default function UsersPage({ user }) {
  const [result, setResult] = useState({ data: [], totalPages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api(`/api/users${qs({ page, limit: 10, search })}`)
      .then((r) => { if (!cancelled) setResult(r); })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [page, search, reloadKey]);

  async function changeRole(target, role) {
    setError('');
    try {
      await api(`/api/users/${target.id}/role`, { method: 'PUT', body: { role } });
      setReloadKey((k) => k + 1);
    } catch (e) {
      setError(e.message);
    }
  }

  async function confirmDelete() {
    try {
      await api(`/api/users/${toDelete.id}`, { method: 'DELETE' });
      if (result.data.length === 1 && page > 1) setPage(page - 1);
      else setReloadKey((k) => k + 1);
    } catch (e) {
      setError(e.message);
    }
    setToDelete(null);
  }

  const columns = [
    { key: 'name', label: 'Nom' },
    { key: 'email', label: 'Email' },
    {
      key: 'role',
      label: 'Rôle',
      render: (u) => (
        <select
          aria-label={`Rôle de ${u.name}`}
          value={u.role}
          disabled={u.id === user.id}
          onChange={(e) => changeRole(u, e.target.value)}
        >
          <option value="user">Utilisateur</option>
          <option value="admin">Administrateur</option>
        </select>
      ),
    },
  ];

  return (
    <section>
      <h1>Utilisateurs</h1>
      {error && <p role="alert" className="error">{error}</p>}
      <DataTable
        caption="Utilisateurs"
        columns={columns}
        rows={result.data}
        page={page}
        totalPages={result.totalPages}
        onPageChange={setPage}
        search={search}
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        searchPlaceholder="Rechercher par nom ou email"
        renderActions={(u) =>
          u.id === user.id ? null : (
            <button className="btn danger-ghost" onClick={() => setToDelete(u)}>Supprimer</button>
          )
        }
      />
      <ConfirmModal
        open={Boolean(toDelete)}
        title="Supprimer l'utilisateur ?"
        message={toDelete ? `${toDelete.name} et toutes ses recettes et listes seront supprimés.` : ''}
        confirmLabel="Supprimer l'utilisateur"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
