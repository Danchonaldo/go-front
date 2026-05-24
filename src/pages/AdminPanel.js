import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const ROLES = ['user', 'admin'];

export default function AdminPanel() {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [uRes, sRes] = await Promise.all([adminAPI.getUsers(), adminAPI.getStats()]);
      setUsers(uRes.data || []);
      setStats(sRes.data);
    } catch { setError('Failed to load admin data'); }
    finally { setLoading(false); }
  };

  const handleRoleChange = async (userId, role) => {
    try {
      await adminAPI.updateRole(userId, role);
      setUsers(u => u.map(x => x.id === userId ? { ...x, role } : x));
      setSuccess('Role updated successfully');
      setTimeout(() => setSuccess(''), 2500);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update role');
      setTimeout(() => setError(''), 2500);
    }
  };

  const handleDeleteUser = async (userId, name) => {
    if (!window.confirm(`Delete user "${name}"? This will also delete all their boards and tasks.`)) return;
    try {
      await adminAPI.deleteUser(userId);
      setUsers(u => u.filter(x => x.id !== userId));
      setSuccess('User deleted');
      setTimeout(() => setSuccess(''), 2500);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete user');
      setTimeout(() => setError(''), 2500);
    }
  };

  const initials = (name) => name ? name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2) : '?';

  return (
    <div className="app">
      <header className="navbar">
        <div className="navbar-brand">
          <button className="back-btn" onClick={() => navigate('/')}>← Dashboard</button>
          <span className="navbar-sep" />
          <div className="logo-icon">⚙</div>
          <span className="logo-text">Admin Panel</span>
        </div>
        <div className="navbar-right">
          <div className="user-chip">
            <div className="user-avatar">{initials(user?.name || '')}</div>
            <span>{user?.name}</span>
            <span className="role-badge role-admin">Admin</span>
          </div>
          <button className="btn btn-ghost" onClick={logout}>Sign out</button>
        </div>
      </header>

      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Admin Panel</h1>
            <p className="page-subtitle">Manage users and roles</p>
          </div>
        </div>

        {error && <div className="alert alert-error" style={{marginBottom:16}}>{error}</div>}
        {success && <div className="alert alert-success" style={{marginBottom:16}}>{success}</div>}

        {/* Stats */}
        {stats && (
          <div className="admin-stats-grid">
            <div className="admin-stat-card">
              <div className="admin-stat-num">{stats.users}</div>
              <div className="admin-stat-label">Total Users</div>
            </div>
            <div className="admin-stat-card">
              <div className="admin-stat-num">{stats.boards}</div>
              <div className="admin-stat-label">Total Boards</div>
            </div>
            <div className="admin-stat-card">
              <div className="admin-stat-num">{stats.tasks}</div>
              <div className="admin-stat-label">Total Tasks</div>
            </div>
            <div className="admin-stat-card">
              <div className="admin-stat-num" style={{color:'#64748b'}}>{stats.todo}</div>
              <div className="admin-stat-label">To Do</div>
            </div>
            <div className="admin-stat-card">
              <div className="admin-stat-num" style={{color:'#6399ff'}}>{stats.in_progress}</div>
              <div className="admin-stat-label">In Progress</div>
            </div>
            <div className="admin-stat-card">
              <div className="admin-stat-num" style={{color:'#34d399'}}>{stats.done}</div>
              <div className="admin-stat-label">Done</div>
            </div>
          </div>
        )}

        {/* Users Table */}
        <div className="admin-section">
          <h2 className="admin-section-title">Users ({users.length})</h2>
          {loading ? (
            <div className="loading-spinner">Loading users</div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>User</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id} className={u.id === user?.id ? 'current-user-row' : ''}>
                      <td style={{opacity:.5}}>#{u.id}</td>
                      <td>
                        <div style={{display:'flex',alignItems:'center',gap:8}}>
                          <div className="user-avatar" style={{width:30,height:30,fontSize:12,flexShrink:0}}>{initials(u.name)}</div>
                          <span>{u.name}{u.id === user?.id ? ' (you)' : ''}</span>
                        </div>
                      </td>
                      <td style={{opacity:.7}}>{u.email}</td>
                      <td>
                        <select
                          className="role-select"
                          value={u.role}
                          disabled={u.id === user?.id}
                          onChange={e => handleRoleChange(u.id, e.target.value)}
                          style={{color: u.role === 'admin' ? '#f87171' : '#94a3b8'}}
                        >
                          {ROLES.map(r => (
                            <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>
                          ))}
                        </select>
                      </td>
                      <td style={{opacity:.5}}>
                        {new Date(u.created_at).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'})}
                      </td>
                      <td>
                        {u.id !== user?.id && (
                          <button
                            className="btn-icon danger"
                            onClick={() => handleDeleteUser(u.id, u.name)}
                            title="Delete user"
                          >🗑</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Role descriptions */}
        <div className="admin-section">
          <h2 className="admin-section-title">Role Permissions</h2>
          <div className="role-cards">
            <div className="role-card">
              <div className="role-card-header">
                <span className="role-badge role-user">User</span>
              </div>
              <ul className="role-perms">
                <li>✅ Create and manage own boards</li>
                <li>✅ Create, edit, delete own tasks</li>
                <li>✅ Set deadlines on tasks</li>
                <li>✅ Mark tasks as done</li>
                <li>❌ Cannot see other users' data</li>
                <li>❌ No admin access</li>
              </ul>
            </div>
            <div className="role-card">
              <div className="role-card-header">
                <span className="role-badge role-admin">Admin</span>
              </div>
              <ul className="role-perms">
                <li>✅ All User permissions</li>
                <li>✅ Access Admin Panel</li>
                <li>✅ View all users</li>
                <li>✅ Manage user roles</li>
                <li>✅ Delete any user</li>
                <li>✅ View system-wide statistics</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
