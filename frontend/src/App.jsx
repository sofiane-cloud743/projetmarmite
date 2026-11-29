import { useEffect, useState } from 'react';
import { api, getToken, setToken } from './api.js';
import AuthPage from './pages/AuthPage.jsx';
import RecipesPage from './pages/RecipesPage.jsx';
import IngredientsPage from './pages/IngredientsPage.jsx';
import ShoppingListsPage from './pages/ShoppingListsPage.jsx';
import UsersPage from './pages/UsersPage.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!getToken());
  const [view, setView] = useState('recipes');

  
  useEffect(() => {
    if (!getToken()) return;
    api('/api/auth/me')
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setReady(true));
  }, []);

  
  useEffect(() => {
    const expired = () => setUser(null);
    window.addEventListener('auth-expired', expired);
    return () => window.removeEventListener('auth-expired', expired);
  }, []);

  if (!ready) return <p className="loading">Chargement…</p>;
  if (!user) return <AuthPage onAuth={(u) => { setUser(u); setView('recipes'); }} />;

  const isAdmin = user.role === 'admin';
  
  const tabs = [
    { id: 'recipes', label: 'Recettes' },
    { id: 'lists', label: 'Listes de courses' },
    { id: 'ingredients', label: 'Ingrédients' },
    ...(isAdmin ? [{ id: 'users', label: 'Utilisateurs' }] : []),
  ];

  function logout() {
    setToken(null);
    setUser(null);
  }

  return (
    <>
      <header className="topbar">
        <span className="brand">Marmite</span>
        <nav aria-label="Navigation principale">
          {tabs.map((t) => (
            <button
              key={t.id}
              className={`tab ${view === t.id ? 'active' : ''}`}
              aria-current={view === t.id ? 'page' : undefined}
              onClick={() => setView(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <div className="who">
          <span>{user.name}{isAdmin ? ' (administrateur)' : ''}</span>
          <button className="btn ghost" onClick={logout}>Se déconnecter</button>
        </div>
      </header>
      <main className="content">
        {view === 'recipes' && <RecipesPage user={user} />}
        {view === 'lists' && <ShoppingListsPage user={user} />}
        {view === 'ingredients' && <IngredientsPage user={user} />}
        {view === 'users' && isAdmin && <UsersPage user={user} />}
      </main>
    </>
  );
}
