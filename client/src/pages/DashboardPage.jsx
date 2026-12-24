import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../hooks/useProjects';
import { projectsApi } from '../api';
import Modal from '../components/Modal';
import './DashboardPage.css';

export default function DashboardPage() {
  const { user } = useAuth();
  const { projects, loading, refetch } = useProjects();
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');
  const [stats, setStats] = useState({});

  useEffect(() => {
    projectsApi.getStats().then((res) => setStats(res.data.data)).catch(() => {}); // the cards keep their dash
  }, []);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setFormError('Project name is required'); return; }
    setCreating(true);
    try {
      const res = await projectsApi.create(form);
      const created = res.data.data.project;
      setShowCreate(false);
      setForm({ name: '', description: '' });
      refetch();
      navigate(`/projects/${created.id}`);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create project');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="dashboard page-enter">
      {/* Header */}
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-greeting">{greeting()}, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="dashboard-subtitle">Here's what's happening across your projects</p>
        </div>
        <button
          id="create-project-btn"
          className="btn btn-primary"
          onClick={() => setShowCreate(true)}
        >
          + New Project
        </button>
      </div>

      {/* Stats row */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-value">{projects.length}</div>
          <div className="stat-label">Projects</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.openTasks ?? '—'}</div>
          <div className="stat-label">Open Tasks</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.openBugs ?? '—'}</div>
          <div className="stat-label">Open Bugs</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.snippets ?? '—'}</div>
          <div className="stat-label">Snippets</div>
        </div>
      </div>

      {/* Projects grid */}
      <section>
        <h2 className="section-title">Your Projects</h2>
        {loading ? (
          <div className="empty-state">
            <div className="spinner" style={{ width: 32, height: 32 }} />
          </div>
        ) : projects.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📁</div>
            <p>No projects yet. Create your first one!</p>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setShowCreate(true)}
            >
              + New Project
            </button>
          </div>
        ) : (
          <div className="project-grid">
            {projects.map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                onClick={() => navigate(`/projects/${p.id}`)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Create project modal */}
      {showCreate && (
        <Modal title="New Project" onClose={() => setShowCreate(false)}>
          <form id="create-project-form" onSubmit={handleCreate}>
            <div className="form-group">
              <label className="form-label" htmlFor="proj-name">Project name</label>
              <input
                id="proj-name"
                className="form-input"
                value={form.name}
                onChange={(e) => { setForm(p => ({ ...p, name: e.target.value })); setFormError(''); }}
                placeholder="My Awesome App"
                required
              />
            </div>
            <div className="form-group" style={{ marginTop: 16 }}>
              <label className="form-label" htmlFor="proj-desc">Description (optional)</label>
              <textarea
                id="proj-desc"
                className="form-textarea"
                value={form.description}
                onChange={(e) => setForm(p => ({ ...p, description: e.target.value }))}
                placeholder="What is this project about?"
                style={{ minHeight: 80 }}
              />
            </div>
            {formError && <div className="auth-error">{formError}</div>}
            <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>
                Cancel
              </button>
              <button id="create-project-submit" type="submit" className="btn btn-primary" disabled={creating}>
                {creating ? <span className="spinner" /> : 'Create Project'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function ProjectCard({ project, onClick }) {
  const colors = ['#7c3aed', '#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed'];
  const color = colors[project.name.charCodeAt(0) % colors.length];

  const roleColors = {
    owner: 'badge-purple',
    admin: 'badge-blue',
    member: 'badge-green',
    viewer: 'badge-gray',
  };

  return (
    <article className="project-card card card-hover" onClick={onClick} tabIndex={0} role="button">
      <div className="project-card-bar" style={{ background: color }} />
      <div className="project-card-body">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <h3 className="project-card-name">{project.name}</h3>
          {project.myRole && (
            <span className={`badge ${roleColors[project.myRole] || 'badge-gray'}`}>
              {project.myRole}
            </span>
          )}
        </div>
        {project.description && (
          <p className="project-card-desc">{project.description}</p>
        )}
        <div className="project-card-meta">
          <span>👥 {project.members?.length || 1} member{project.members?.length !== 1 ? 's' : ''}</span>
          {project.status && project.status !== 'active' && (
            <span className="badge badge-amber">{project.status}</span>
          )}
        </div>
      </div>
    </article>
  );
}
