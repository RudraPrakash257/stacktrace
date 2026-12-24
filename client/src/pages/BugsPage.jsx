import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { bugsApi } from '../api';
import Modal from '../components/Modal';
import './TasksPage.css'; // reuse same layout CSS

const SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'];
const STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed', 'wontfix'];

const severityBadge = {
  low: 'badge-green',
  medium: 'badge-blue',
  high: 'badge-amber',
  critical: 'badge-red',
};

const statusBadge = {
  open: 'badge-red',
  in_progress: 'badge-blue',
  resolved: 'badge-green',
  closed: 'badge-gray',
  wontfix: 'badge-gray',
};

export default function BugsPage() {
  const { projectId } = useParams();
  const [bugs, setBugs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ status: '', severity: '' });
  const [showReport, setShowReport] = useState(false);
  const [selectedBug, setSelectedBug] = useState(null);

  const fetchBugs = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter.status) params.status = filter.status;
      if (filter.severity) params.severity = filter.severity;
      const res = await bugsApi.list(projectId, params);
      setBugs(res.data.data.bugs || []);
    } catch {
      setBugs([]);
    } finally {
      setLoading(false);
    }
  }, [projectId, filter]);

  useEffect(() => { fetchBugs(); }, [fetchBugs]);

  return (
    <div className="tasks-page page-enter">
      <div className="page-header">
        <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
          Bug Tracker
        </h1>
        <button
          id="report-bug-btn"
          className="btn btn-primary"
          onClick={() => setShowReport(true)}
        >
          🐛 Report Bug
        </button>
      </div>

      {/* Filters */}
      <div className="filter-row">
        <select
          id="bug-status-filter"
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
          id="bug-severity-filter"
          className="form-select"
          style={{ width: 140 }}
          value={filter.severity}
          onChange={(e) => setFilter(p => ({ ...p, severity: e.target.value }))}
        >
          <option value="">All severities</option>
          {SEVERITY_OPTIONS.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="empty-state"><div className="spinner" style={{ width: 32, height: 32 }} /></div>
      ) : bugs.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🐛</div>
          <p>No bugs reported. Great job! 🎉</p>
          <button className="btn btn-primary btn-sm" onClick={() => setShowReport(true)}>
            Report a Bug
          </button>
        </div>
      ) : (
        <div className="task-list">
          {bugs.map(bug => (
            <div
              key={bug.id}
              className="task-row card card-hover"
              onClick={() => setSelectedBug(bug)}
            >
              <div className="task-row-main">
                <span className={`badge ${statusBadge[bug.status]}`}>{bug.status}</span>
                <span className="task-row-title">{bug.title}</span>
              </div>
              <div className="task-row-meta">
                <span className={`badge ${severityBadge[bug.severity]}`}>{bug.severity}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showReport && (
        <ReportBugModal
          projectId={projectId}
          onClose={() => setShowReport(false)}
          onCreated={() => { setShowReport(false); fetchBugs(); }}
        />
      )}

      {selectedBug && (
        <BugDetailModal
          bug={selectedBug}
          projectId={projectId}
          onClose={() => setSelectedBug(null)}
          onUpdated={() => { setSelectedBug(null); fetchBugs(); }}
        />
      )}
    </div>
  );
}

function ReportBugModal({ projectId, onClose, onCreated }) {
  const [form, setForm] = useState({ title: '', description: '', severity: 'medium' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || form.description.length < 10) {
      setError('Title required & description must be ≥ 10 chars');
      return;
    }
    setLoading(true);
    try {
      await bugsApi.report(projectId, form);
      onCreated();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to report bug');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title="Report a Bug" onClose={onClose}>
      <form id="report-bug-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="bug-title">Title</label>
          <input
            id="bug-title"
            className="form-input"
            value={form.title}
            onChange={(e) => setForm(p => ({ ...p, title: e.target.value }))}
            placeholder="Brief description of the bug"
            required
          />
        </div>
        <div className="form-group" style={{ marginTop: 14 }}>
          <label className="form-label" htmlFor="bug-desc">Steps to reproduce</label>
          <textarea
            id="bug-desc"
            className="form-textarea"
            value={form.description}
            onChange={(e) => setForm(p => ({ ...p, description: e.target.value }))}
            placeholder="1. Go to... 2. Click... 3. Expected... Actual..."
            style={{ minHeight: 120 }}
          />
        </div>
        <div className="form-group" style={{ marginTop: 14 }}>
          <label className="form-label" htmlFor="bug-severity">Severity</label>
          <select
            id="bug-severity"
            className="form-select"
            value={form.severity}
            onChange={(e) => setForm(p => ({ ...p, severity: e.target.value }))}
          >
            {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {error && <div className="auth-error">{error}</div>}
        <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button id="report-bug-submit" type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <span className="spinner" /> : 'Report Bug'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function BugDetailModal({ bug, projectId, onClose, onUpdated }) {
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [currentBug, setCurrentBug] = useState(bug);

  const handleStatusChange = async (status) => {
    try {
      const res = await bugsApi.update(projectId, currentBug.id, { status });
      // Update local state to keep modal open with fresh data
      if (res.data.data.bug) {
        setCurrentBug(res.data.data.bug);
      } else {
        setCurrentBug(prev => ({ ...prev, status }));
      }
      onUpdated();
    } catch {
      // status change failed, no-op
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmitting(true);
    try {
      await bugsApi.addComment(projectId, currentBug.id, comment);
      setComment('');
      onUpdated();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title={currentBug.title} onClose={onClose} maxWidth={640}>
      <div style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 16, whiteSpace: 'pre-wrap' }}>
        {currentBug.description}
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 20 }}>
        <span className={`badge ${statusBadge[currentBug.status]}`}>{currentBug.status}</span>
        <span className={`badge ${severityBadge[currentBug.severity]}`}>{currentBug.severity}</span>
        <select
          id="bug-status-change"
          className="form-select"
          style={{ width: 140, marginLeft: 'auto', fontSize: 12 }}
          value={currentBug.status}
          onChange={(e) => handleStatusChange(e.target.value)}
        >
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="divider" />
      <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 12 }}>
        Comments ({currentBug.comments?.length || 0})
      </div>
      {(currentBug.comments || []).map((c) => (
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
      <form id="bug-comment-form" onSubmit={handleAddComment} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <input
          id="bug-comment-input"
          className="form-input"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Write a comment..."
          style={{ flex: 1 }}
        />
        <button id="bug-comment-submit" type="submit" className="btn btn-primary" disabled={submitting}>
          Send
        </button>
      </form>
    </Modal>
  );
}
