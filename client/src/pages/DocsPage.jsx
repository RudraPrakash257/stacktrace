import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { docsApi } from '../api';
import Modal from '../components/Modal';
import './TasksPage.css';

const DOC_TYPES = ['page', 'readme', 'wiki', 'runbook', 'adr', 'other'];

const typeIcon = {
  page: '📄',
  readme: '📖',
  wiki: '🌐',
  runbook: '⚙️',
  adr: '📐',
  other: '📝',
};

export default function DocsPage() {
  const { projectId } = useParams();
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await docsApi.list(projectId);
      setDocs(res.data.data.docs || []);
    } catch {
      setDocs([]);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);

  const filtered = searchQuery
    ? docs.filter(d => d.title.toLowerCase().includes(searchQuery.toLowerCase()))
    : docs;

  return (
    <div className="tasks-page page-enter">
      <div className="page-header">
        <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
          Documentation
        </h1>
        <button id="create-doc-btn" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + New Doc
        </button>
      </div>

      {/* Search */}
      <div className="filter-row">
        <input
          id="doc-search"
          className="form-input"
          style={{ maxWidth: 300 }}
          placeholder="Search docs..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="empty-state"><div className="spinner" style={{ width: 32, height: 32 }} /></div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📄</div>
          <p>No documents yet.</p>
          <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
            + New Doc
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
          {filtered.map(doc => (
            <div
              key={doc.id}
              className="card card-hover"
              style={{ cursor: 'pointer', padding: 16 }}
              onClick={() => setEditingDoc(doc)}
            >
              <div style={{ fontSize: 24, marginBottom: 8 }}>{typeIcon[doc.type] || '📝'}</div>
              <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)', marginBottom: 4 }}>
                {doc.title}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {doc.type} · Updated {new Date(doc.updatedAt).toLocaleDateString()}
              </div>
              {doc.tags?.length > 0 && (
                <div style={{ display: 'flex', gap: 4, marginTop: 8, flexWrap: 'wrap' }}>
                  {doc.tags.map(t => (
                    <span key={t} className="badge badge-gray">{t}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <CreateDocModal
          projectId={projectId}
          onClose={() => setShowCreate(false)}
          onCreated={() => { setShowCreate(false); fetchDocs(); }}
        />
      )}

      {editingDoc && (
        <DocEditorModal
          doc={editingDoc}
          projectId={projectId}
          onClose={() => setEditingDoc(null)}
          onSaved={() => { setEditingDoc(null); fetchDocs(); }}
        />
      )}
    </div>
  );
}

function CreateDocModal({ projectId, onClose, onCreated }) {
  const [form, setForm] = useState({ title: '', type: 'page', content: '', tags: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { setError('Title is required'); return; }
    setLoading(true);
    try {
      const tags = form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [];
      await docsApi.create(projectId, { ...form, tags });
      onCreated();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create document');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title="New Document" onClose={onClose} maxWidth={560}>
      <form id="create-doc-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="doc-title">Title</label>
          <input
            id="doc-title"
            className="form-input"
            value={form.title}
            onChange={(e) => setForm(p => ({ ...p, title: e.target.value }))}
            placeholder="Getting Started"
            required
          />
        </div>
        <div className="form-group" style={{ marginTop: 14 }}>
          <label className="form-label" htmlFor="doc-type">Type</label>
          <select
            id="doc-type"
            className="form-select"
            value={form.type}
            onChange={(e) => setForm(p => ({ ...p, type: e.target.value }))}
          >
            {DOC_TYPES.map(t => (
              <option key={t} value={t}>{typeIcon[t]} {t}</option>
            ))}
          </select>
        </div>
        <div className="form-group" style={{ marginTop: 14 }}>
          <label className="form-label" htmlFor="doc-tags">Tags (comma-separated)</label>
          <input
            id="doc-tags"
            className="form-input"
            value={form.tags}
            onChange={(e) => setForm(p => ({ ...p, tags: e.target.value }))}
            placeholder="api, setup, tutorial"
          />
        </div>
        {error && <div className="auth-error">{error}</div>}
        <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button id="create-doc-submit" type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <span className="spinner" /> : 'Create Doc'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function DocEditorModal({ doc, projectId, onClose, onSaved }) {
  const [content, setContent] = useState(doc.content || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await docsApi.update(projectId, doc.id, { content });
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={doc.title} onClose={onClose} maxWidth={720}>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
        {typeIcon[doc.type]} {doc.type} · Last updated {new Date(doc.updatedAt).toLocaleString()}
      </p>
      <textarea
        id="doc-content-editor"
        className="form-textarea"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        style={{ minHeight: 300, fontFamily: 'var(--font-mono)', fontSize: 13 }}
        placeholder="Write your document content here (Markdown supported)..."
      />
      <div style={{ display: 'flex', gap: 10, marginTop: 16, justifyContent: 'flex-end' }}>
        <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button id="save-doc-btn" className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? <span className="spinner" /> : '💾 Save'}
        </button>
      </div>
    </Modal>
  );
}
