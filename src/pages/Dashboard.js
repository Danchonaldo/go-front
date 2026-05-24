import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { boardsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const STRIPES = ['stripe-0','stripe-1','stripe-2','stripe-3','stripe-4','stripe-5'];

export default function Dashboard() {
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: '', description: '' });
  const [error, setError] = useState('');
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { fetchBoards(); }, []);

  const fetchBoards = async () => {
    try {
      const res = await boardsAPI.getAll();
      setBoards(res.data || []);
    } catch { setError('Failed to load boards'); }
    finally { setLoading(false); }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    try {
      await boardsAPI.create(form);
      setForm({ title: '', description: '' });
      setShowModal(false);
      fetchBoards();
    } catch { setError('Failed to create board'); }
  };

  const handleDelete = async (id, e) => {
    e.preventDefault(); e.stopPropagation();
    if (!window.confirm('Delete this board and all its tasks?')) return;
    try {
      await boardsAPI.delete(id);
      setBoards(b => b.filter(x => x.id !== id));
    } catch { setError('Failed to delete'); }
  };

  const initials = (name) => name ? name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2) : '?';

  return (
    <div className="app">
      <header className="navbar">
        <div className="navbar-brand">
          <div className="logo-icon">📋</div>
          <span className="logo-text">TaskBoard</span>
        </div>
        <div className="navbar-right">
          {isAdmin() && (
            <button className="btn btn-ghost" onClick={() => navigate('/admin')}>⚙ Admin Panel</button>
          )}
          <div className="user-chip">
            <div className="user-avatar">{initials(user?.name || '')}</div>
            <span>{user?.name}</span>
            {user?.role === 'admin' && <span className="role-badge role-admin">Admin</span>}
          </div>
          <button className="btn btn-ghost" onClick={logout}>Sign out</button>
        </div>
      </header>

      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">My Workspace</h1>
            <p className="page-subtitle">{boards.length} board{boards.length !== 1 ? 's' : ''}</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + New board
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="loading-spinner">Loading boards</div>
        ) : (
          <div className="boards-grid">
            {boards.map((board, i) => (
              <Link key={board.id} to={`/board/${board.id}`} className="board-card">
                <div className={`board-card-stripe ${STRIPES[i % STRIPES.length]}`} />
                <div className="board-card-header">
                  <h3>{board.title}</h3>
                  <button className="btn-icon danger" onClick={e => handleDelete(board.id, e)} title="Delete">✕</button>
                </div>
                <p className="board-desc">{board.description || 'No description'}</p>
                <div className="board-card-footer">
                  Created {new Date(board.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </div>
              </Link>
            ))}
            <button className="board-card-new" onClick={() => setShowModal(true)}>
              <div className="plus-icon">+</div>
              <span>New board</span>
            </button>
          </div>
        )}
      </main>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Create board</h3>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label>Board name</label>
                <input type="text" value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="e.g. Product Roadmap" required autoFocus />
              </div>
              <div className="form-group" style={{marginTop: 12}}>
                <label>Description <span style={{opacity:.4, textTransform:'none', letterSpacing:0}}>(optional)</span></label>
                <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="What's this board about?" rows={3} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create board</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
