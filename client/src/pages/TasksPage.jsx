import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { tasksApi } from '../api';
import Modal from '../components/Modal';
import './TasksPage.css';

const STATUS_OPTIONS = ['todo', 'in_progress', 'in_review', 'done', 'cancelled'];
const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'];

const statusBadge = {
  todo: 'badge-gray',
  in_progress: 'badge-blue',
  in_review: 'badge-amber',
  done: 'badge-green',
  cancelled: 'badge-red',
};

const priorityBadge = {
  low: 'badge-gray',
  medium: 'badge-blue',
  high: 'badge-amber',
  critical: 'badge-red',
};

export default function TasksPage() {
  const { projectId } = useParams();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ status: '', priority: '' });
  const [showCreate, setShowCreate] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter.status) params.status = filter.status;
      if (filter.priority) params.priority = filter.priority;
      const res = await tasksApi.list(projectId, params);
      setTasks(res.data.data.tasks || []);
    } catch {
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, [projectId, filter]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  return (
    <div className="tasks-page page-enter">
      <div className="page-header">
        <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
          Tasks
        </h1>
        <button
          id="create-task-btn"
          className="btn btn-primary"
          onClick={() => setShowCreate(true)}
        >
          + New Task
        </button>
      </div>

      {/* Filters */}
      <div className="filter-row">
        <select
          id="task-status-filter"
          className="form-select"
          style={{ width: 140 }}
          value={filter.status}
          onChange={(e) => setFilter(p => ({ ...p, status: e.target.value }))}
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          id="task-priority-filter"
          className="form-select"
          style={{ width: 140 }}
          value={filter.priority}
          onChange={(e) => setFilter(p => ({ ...p, priority: e.target.value }))}
        >
          <option value="">All priorities</option>
          {PRIORITY_OPTIONS.map(p => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>

      {/* Task list */}
      {loading ? (
        <div className="empty-state"><div className="spinner" style={{ width: 32, height: 32 }} /></div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">✅</div>
          <p>No tasks yet.</p>
          <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
            + New Task
          </button>
        </div>
      ) : (
        <div className="task-list">
          {tasks.map(task => (
            <TaskRow
              key={task.id}
              task={task}
              onClick={() => setSelectedTask(task)}
              onStatusChange={async (status) => {
                await tasksApi.update(projectId, task.id, { status });
                fetchTasks();
              }}
            />
          ))}
        </div>
      )}

      {/* Create Task Modal */}
      {showCreate && (
        <CreateTaskModal
          projectId={projectId}
          onClose={() => setShowCreate(false)}
          onCreated={() => { setShowCreate(false); fetchTasks(); }}
        />
      )}

      {/* Task Detail Modal */}
      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          projectId={projectId}
          onClose={() => setSelectedTask(null)}
          onUpdated={fetchTasks}
        />
      )}
    </div>
  );
}

function TaskRow({ task, onClick, onStatusChange }) {
  return (
    <div className="task-row card card-hover" onClick={onClick}>
      <div className="task-row-main">
        <span className={`badge ${statusBadge[task.status]}`}>{task.status?.replace('_', ' ')}</span>
        <span className="task-row-title">{task.title}</span>
      </div>
      <div className="task-row-meta">
        <span className={`badge ${priorityBadge[task.priority]}`}>{task.priority}</span>
        {task.dueDate && (
          <span className="text-muted text-sm">
            📅 {new Date(task.dueDate).toLocaleDateString()}
          </span>
        )}
        <select
          className="form-select"
          style={{ width: 130, fontSize: 12, padding: '4px 8px' }}
          value={task.status}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => { e.stopPropagation(); onStatusChange(e.target.value); }}
        >
          {STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

function CreateTaskModal({ projectId, onClose, onCreated }) {
  const [form, setForm] = useState({ title: '', description: '', priority: 'medium', status: 'todo' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { setError('Title is required'); return; }
    setLoading(true);
    try {
      await tasksApi.create(projectId, form);
      onCreated();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create task');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title="New Task" onClose={onClose}>
      <form id="create-task-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="task-title">Title</label>
          <input
            id="task-title"
            className="form-input"
            value={form.title}
            onChange={(e) => setForm(p => ({ ...p, title: e.target.value }))}
            placeholder="What needs to be done?"
            required
          />
        </div>
        <div className="form-group" style={{ marginTop: 14 }}>
          <label className="form-label" htmlFor="task-desc">Description</label>
          <textarea
            id="task-desc"
            className="form-textarea"
            value={form.description}
            onChange={(e) => setForm(p => ({ ...p, description: e.target.value }))}
            placeholder="Details..."
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="task-priority">Priority</label>
            <select id="task-priority" className="form-select" value={form.priority}
              onChange={(e) => setForm(p => ({ ...p, priority: e.target.value }))}>
              {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="task-status">Status</label>
            <select id="task-status" className="form-select" value={form.status}
              onChange={(e) => setForm(p => ({ ...p, status: e.target.value }))}>
              {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
        </div>
        {error && <div className="auth-error">{error}</div>}
        <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button id="create-task-submit" type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <span className="spinner" /> : 'Create Task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function TaskDetailModal({ task, projectId, onClose, onUpdated }) {
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmitting(true);
    try {
      await tasksApi.addComment(projectId, task.id, comment);
      setComment('');
      onUpdated();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title={task.title} onClose={onClose} maxWidth={640}>
      <div style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 16 }}>
        {task.description || <span className="text-muted">No description</span>}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
        <span className={`badge ${statusBadge[task.status]}`}>{task.status?.replace('_', ' ')}</span>
        <span className={`badge ${priorityBadge[task.priority]}`}>{task.priority}</span>
        {task.dueDate && (
          <span className="badge badge-gray">📅 {new Date(task.dueDate).toLocaleDateString()}</span>
        )}
      </div>

      {/* Comments */}
      <div className="divider" />
      <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 12 }}>
        Comments ({task.comments?.length || 0})
      </div>
      {(task.comments || []).map((c) => (
        <div key={c.id} style={{
          padding: '10px 14px',
          background: 'var(--bg-input)',
          borderRadius: 'var(--r-md)',
          marginBottom: 8,
          fontSize: 13,
        }}>
          <div style={{ fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 4 }}>
            {c.author?.name || 'User'}
          </div>
          {c.body}
        </div>
      ))}
      <form id="task-comment-form" onSubmit={handleAddComment} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <input
          id="task-comment-input"
          className="form-input"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Write a comment..."
          style={{ flex: 1 }}
        />
        <button id="task-comment-submit" type="submit" className="btn btn-primary" disabled={submitting}>
          Send
        </button>
      </form>
    </Modal>
  );
}
