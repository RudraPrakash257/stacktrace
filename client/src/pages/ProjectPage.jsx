import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useProject } from '../hooks/useProjects';
import { projectsApi } from '../api';
import Modal from '../components/Modal';
import './ProjectPage.css';

export default function ProjectPage() {
  const { projectId } = useParams();
  const { project, loading, error, refetch } = useProject(projectId);
  const [showInvite, setShowInvite] = useState(false);

  if (loading) {
    return (
      <div className="empty-state">
        <div className="spinner" style={{ width: 32, height: 32 }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">⚠️</div>
        <p>{error}</p>
      </div>
    );
  }

  if (!project) return null;

  const roleColors = { owner: 'badge-purple', admin: 'badge-blue', member: 'badge-green', viewer: 'badge-gray' };

  return (
    <div className="project-page page-enter">
      {/* Header */}
      <div className="project-header">
        <div>
          <h1 className="project-title">{project.name}</h1>
          {project.description && (
            <p className="project-desc">{project.description}</p>
          )}
        </div>
        {project.myRole && (
          <span className={`badge ${roleColors[project.myRole] || 'badge-gray'}`} style={{ fontSize: 12 }}>
            {project.myRole}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        {(project.myRole === 'owner' || project.myRole === 'admin') && (
          <button className="btn btn-primary btn-sm" onClick={() => setShowInvite(true)}>
            + Invite Member
          </button>
        )}
      </div>

      {/* Quick nav */}
      <div className="project-nav-grid">
        <NavCard
          to={`/projects/${projectId}/tasks`}
          icon="✅"
          title="Tasks"
          description="Track work items and feature requests"
          color="#7c3aed"
        />
        <NavCard
          to={`/projects/${projectId}/bugs`}
          icon="🐛"
          title="Bug Tracker"
          description="Report and resolve defects"
          color="#ef4444"
        />
        <NavCard
          to={`/projects/${projectId}/docs`}
          icon="📄"
          title="Docs"
          description="Wiki, runbooks, and ADRs"
          color="#2563eb"
        />
      </div>

      {/* Members section */}
      {project.members && project.members.length > 0 && (
        <section className="project-members-section">
          <h2 className="section-title">Team Members</h2>
          <div className="members-list">
            {project.members.map((m) => (
              <div key={m.user?._id || m.user} className="member-row">
                <div className="sidebar-avatar" style={{ width: 36, height: 36, fontSize: 14 }}>
                  {m.user?.name?.[0]?.toUpperCase() || '?'}
                </div>
                <div>
                  <div style={{ fontWeight: 500, fontSize: 14 }}>{m.user?.name || 'Unknown'}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{m.user?.email}</div>
                </div>
                <span className={`badge ${roleColors[m.role] || 'badge-gray'}`} style={{ marginLeft: 'auto' }}>
                  {m.role}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {showInvite && (
        <InviteMemberModal
          projectId={projectId}
          onClose={() => setShowInvite(false)}
          onInvited={() => { setShowInvite(false); refetch(); }}
        />
      )}
    </div>
  );
}

function NavCard({ to, icon, title, description, color }) {
  return (
    <Link to={to} className="nav-card card card-hover">
      <div className="nav-card-icon" style={{ background: `${color}22`, color }}>
        {icon}
      </div>
      <div className="nav-card-content">
        <h3 className="nav-card-title">{title}</h3>
        <p className="nav-card-desc">{description}</p>
      </div>
      <span className="nav-card-arrow" style={{ color: 'var(--text-muted)' }}>→</span>
    </Link>
  );
}

function InviteMemberModal({ projectId, onClose, onInvited }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await projectsApi.inviteMember(projectId, { email, role });
      onInvited();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to invite member');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title="Invite Team Member" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Email Address</label>
          <input
            type="email"
            className="form-input"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setError(''); }}
            placeholder="developer@yourstudio.com"
            required
          />
        </div>
        <div className="form-group" style={{ marginTop: 14 }}>
          <label className="form-label">Role</label>
          <select
            className="form-select"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="admin">Admin</option>
            <option value="member">Member</option>
            <option value="viewer">Viewer</option>
          </select>
        </div>
        {error && <div className="auth-error" style={{ marginTop: 14 }}>{error}</div>}
        <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <span className="spinner" /> : 'Send Invite'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
