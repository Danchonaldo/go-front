import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { boardsAPI, tasksAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const COLUMNS = [
  { id: 'todo',        label: 'To Do',       dot: '#64748b' },
  { id: 'in-progress', label: 'In Progress',  dot: '#6399ff' },
  { id: 'done',        label: 'Done',         dot: '#34d399' },
];

const EMPTY_FORM = { title: '', content: '', priority: 'medium', status: 'todo', deadline: '' };

function formatDeadline(deadline) {
  if (!deadline) return null;
  const d = new Date(deadline);
  const now = new Date();
  const diff = d - now;
  const overdue = diff < 0;
  const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return { label, overdue };
}

export default function BoardDetail() {
  const { id } = useParams();
  const { user, logout } = useAuth();
  const [board, setBoard] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [dragTask, setDragTask] = useState(null);
  const [dragOver, setDragOver] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const [bRes, tRes] = await Promise.all([boardsAPI.getById(id), boardsAPI.getTasks(id)]);
      setBoard(bRes.data);
      setTasks(tRes.data || []);
    } catch { setError('Failed to load board'); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = (status = 'todo') => {
    setEditTask(null);
    setForm({ ...EMPTY_FORM, status });
    setShowModal(true);
  };

  const openEdit = (task, e) => {
    e.stopPropagation();
    setEditTask(task);
    // Format deadline for date input
    let deadlineVal = '';
    if (task.deadline) {
      deadlineVal = new Date(task.deadline).toISOString().split('T')[0];
    }
    setForm({ title: task.title, content: task.content || '', priority: task.priority, status: task.status, deadline: deadlineVal });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        board_id: parseInt(id),
        deadline: form.deadline ? form.deadline : null,
      };
      if (editTask) {
        await tasksAPI.update(editTask.id, payload);
      } else {
        await tasksAPI.create(payload);
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save task');
    }
  };

  const handleDelete = async (taskId, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this task?')) return;
    try {
      await tasksAPI.delete(taskId);
      setTasks(t => t.filter(x => x.id !== taskId));
    } catch { setError('Failed to delete task'); }
  };

  const handleMarkDone = async (task, e) => {
    e.stopPropagation();
    try {
      const newStatus = task.status === 'done' ? 'todo' : 'done';
      await tasksAPI.updateStatus(task.id, newStatus);
      setTasks(t => t.map(x => x.id === task.id ? { ...x, status: newStatus } : x));
    } catch { setError('Failed to update status'); }
  };

  const handleDrop = async (status) => {
    if (!dragTask || dragTask.status === status) { setDragOver(null); return; }
    try {
      await tasksAPI.updateStatus(dragTask.id, status);
      setTasks(t => t.map(x => x.id === dragTask.id ? { ...x, status } : x));
    } catch { setError('Failed to update status'); }
    setDragTask(null);
    setDragOver(null);
  };

  const byStatus = (s) => tasks.filter(t => t.status === s);

  const initials = (name) => name ? name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2) : '?';

  const totalDone = tasks.filter(t => t.status === 'done').length;
  const progress = tasks.length ? Math.round((totalDone / tasks.length) * 100) : 0;

  if (loading) return (
    <div className="app">
      <header className="navbar">
        <div className="navbar-brand"><div className="logo-icon">📋</div><span className="logo-text">TaskBoard</span></div>
      </header>
      <div className="loading-spinner">Loading board</div>
    </div>
  );

  return (
    <div className="app">
      <header className="navbar">
        <div className="navbar-brand">
          <Link to="/" className="back-btn">← Boards</Link>
          <span className="navbar-sep" />
          <div className="logo-icon">📋</div>
          <span className="logo-text">{board?.title}</span>
        </div>
        <div className="navbar-right">
          <button className="btn btn-primary" onClick={() => openCreate()}>+ Add task</button>
          <div className="user-chip">
            <div className="user-avatar">{initials(user?.name || '')}</div>
            <span>{user?.name}</span>
            {user?.role && user.role !== 'user' && (
              <span className={`role-badge role-${user.role}`}>{user.role}</span>
            )}
          </div>
          <button className="btn btn-ghost" onClick={logout}>Sign out</button>
        </div>
      </header>

      <div className="board-main">
        <div className="board-header-bar">
          <div className="board-header-left">
            <div>
              <div className="board-header-title">{board?.title}</div>
              {board?.description && <div className="board-header-desc">{board.description}</div>}
            </div>
          </div>
          <div className="board-stats">
            <div className="stat-item">
              <span className="stat-num">{tasks.length}</span>
              <span className="stat-label">Total</span>
            </div>
            <div className="stat-item">
              <span className="stat-num" style={{color:'#64748b'}}>{byStatus('todo').length}</span>
              <span className="stat-label">To Do</span>
            </div>
            <div className="stat-item">
              <span className="stat-num" style={{color:'#6399ff'}}>{byStatus('in-progress').length}</span>
              <span className="stat-label">Active</span>
            </div>
            <div className="stat-item">
              <span className="stat-num" style={{color:'#34d399'}}>{totalDone}</span>
              <span className="stat-label">Done</span>
            </div>
            <div className="stat-item">
              <span className="stat-num" style={{color: progress === 100 ? '#34d399' : '#fbbf24'}}>{progress}%</span>
              <span className="stat-label">Progress</span>
            </div>
          </div>
        </div>

        {error && <div className="alert alert-error" style={{marginBottom:16}}>{error}</div>}

        <div className="kanban-board">
          {COLUMNS.map(col => (
            <div
              key={col.id}
              className={`kanban-column${dragOver === col.id ? ' drag-over' : ''}`}
              onDragOver={e => { e.preventDefault(); setDragOver(col.id); }}
              onDragLeave={() => setDragOver(null)}
              onDrop={() => handleDrop(col.id)}
            >
              <div className="kanban-col-header">
                <div className="col-label">
                  <span className="col-dot" style={{background: col.dot}} />
                  <h3>{col.label}</h3>
                </div>
                <span className="task-count">{byStatus(col.id).length}</span>
              </div>

              <div className="kanban-tasks">
                {byStatus(col.id).length === 0 && (
                  <div className="empty-col">Drop tasks here</div>
                )}
                {byStatus(col.id).map(task => {
                  const dl = formatDeadline(task.deadline);
                  return (
                    <div
                      key={task.id}
                      className={`task-card${task.status === 'done' ? ' task-done' : ''}`}
                      draggable
                      onDragStart={() => setDragTask(task)}
                      onDragEnd={() => { setDragTask(null); setDragOver(null); }}
                    >
                      <div className="task-card-top">
                        <h4 className="task-title">{task.title}</h4>
                        <div className="task-card-actions">
                          <button
                            className={`btn-icon${task.status === 'done' ? ' done-active' : ''}`}
                            onClick={e => handleMarkDone(task, e)}
                            title={task.status === 'done' ? 'Mark as To Do' : 'Mark as Done'}
                          >✓</button>
                          <button className="btn-icon" onClick={e => openEdit(task, e)} title="Edit">✏️</button>
                          <button className="btn-icon danger" onClick={e => handleDelete(task.id, e)} title="Delete">🗑</button>
                        </div>
                      </div>
                      {task.content && <p className="task-content">{task.content}</p>}
                      {dl && (
                        <div className={`task-deadline${dl.overdue ? ' deadline-overdue' : ''}`}>
                          🗓 {dl.label}{dl.overdue ? ' (overdue)' : ''}
                        </div>
                      )}
                      <div className="task-card-meta">
                        <span className={`tag tag-${task.priority}`}>{task.priority}</span>
                        <span className={`tag tag-${task.status}`}>{task.status}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button className="add-task-btn" onClick={() => openCreate(col.id)}>+ Add card</button>
            </div>
          ))}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editTask ? 'Edit task' : 'New task'}</h3>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Title</label>
                <input type="text" value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Task title" required autoFocus />
              </div>
              <div className="form-group" style={{marginTop:12}}>
                <label>Description <span style={{opacity:.4,textTransform:'none',letterSpacing:0}}>(optional)</span></label>
                <textarea value={form.content} onChange={e => setForm({...form, content: e.target.value})} placeholder="Add details…" rows={3} />
              </div>
              <div className="form-row" style={{marginTop:12}}>
                <div className="form-group">
                  <label>Priority</label>
                  <select value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                    <option value="todo">To Do</option>
                    <option value="in-progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>
              </div>
              <div className="form-group" style={{marginTop:12}}>
                <label>Deadline <span style={{opacity:.4,textTransform:'none',letterSpacing:0}}>(optional)</span></label>
                <input
                  type="date"
                  value={form.deadline}
                  onChange={e => setForm({...form, deadline: e.target.value})}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editTask ? 'Save changes' : 'Create task'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
