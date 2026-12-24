import { useState, useEffect, useCallback } from 'react';
import { snippetsApi } from '../api';
import Modal from '../components/Modal';
import './TasksPage.css';

const LANGUAGES = [
  'javascript', 'typescript', 'python', 'java', 'c', 'cpp', 'csharp', 'go',
  'rust', 'ruby', 'php', 'swift', 'kotlin', 'shell', 'sql', 'html', 'css',
  'json', 'yaml', 'markdown', 'plaintext', 'other',
];

const langColors = {
  javascript: '#f7df1e',
  typescript: '#3178c6',
  python: '#3776ab',
  java: '#ed8b00',
  go: '#00acd7',
  rust: '#ce412b',
  ruby: '#cc342d',
  php: '#777bb4',
  shell: '#4eaa25',
  sql: '#336791',
  html: '#e34f26',
  css: '#264de4',
};

export default function SnippetsPage() {
  const [snippets, setSnippets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedSnippet, setSelectedSnippet] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [langFilter, setLangFilter] = useState('');

  const fetchSnippets = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (langFilter) params.language = langFilter;
      const res = await snippetsApi.list(params);
      setSnippets(res.data.data.snippets || []);
    } catch {
      setSnippets([]);
    } finally {
      setLoading(false);
    }
  }, [langFilter]);

  useEffect(() => { fetchSnippets(); }, [fetchSnippets]);

  const filtered = searchQuery
    ? snippets.filter(s =>
        s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.tags?.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : snippets;

  const handleToggleFavorite = async (id, e) => {
    e.stopPropagation();
    await snippetsApi.toggleFavorite(id);
    fetchSnippets();
  };

  return (
    <div className="tasks-page page-enter">
      <div className="page-header">
        <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
          Snippets
        </h1>
        <button id="create-snippet-btn" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + New Snippet
        </button>
      </div>

      <div className="filter-row">
        <input
          id="snippet-search"
          className="form-input"
          style={{ maxWidth: 260 }}
          placeholder="Search snippets..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <select
          id="snippet-lang-filter"
          className="form-select"
          style={{ width: 160 }}
          value={langFilter}
          onChange={(e) => setLangFilter(e.target.value)}
        >
          <option value="">All languages</option>
          {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="empty-state"><div className="spinner" style={{ width: 32, height: 32 }} /></div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📋</div>
          <p>No snippets yet.</p>
          <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
            + New Snippet
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
          {filtered.map(s => (
            <SnippetCard
              key={s.id}
              snippet={s}
              onClick={() => setSelectedSnippet(s)}
              onFavorite={(e) => handleToggleFavorite(s.id, e)}
            />
          ))}
        </div>
      )}

      {showCreate && (
        <CreateSnippetModal
          onClose={() => setShowCreate(false)}
          onCreated={() => { setShowCreate(false); fetchSnippets(); }}
        />
      )}

      {selectedSnippet && (
        <SnippetViewModal
          snippet={selectedSnippet}
          onClose={() => setSelectedSnippet(null)}
          onDeleted={() => { setSelectedSnippet(null); fetchSnippets(); }}
        />
      )}
    </div>
  );
}

function SnippetCard({ snippet, onClick, onFavorite }) {
  const color = langColors[snippet.language] || '#888';
  return (
    <div className="card card-hover" style={{ cursor: 'pointer', overflow: 'hidden', padding: 0 }} onClick={onClick}>
      <div style={{ height: 3, background: color }} />
      <div style={{ padding: '14px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
            {snippet.title}
          </h3>
          <button
            className="btn btn-ghost btn-icon"
            style={{ padding: 4, fontSize: 14, flexShrink: 0 }}
            onClick={onFavorite}
            title="Toggle favorite"
          >
            {snippet.favoriteCount > 0 ? '⭐' : '☆'}
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span
            className="badge badge-gray"
            style={{ borderLeft: `3px solid ${color}`, paddingLeft: 6 }}
          >
            {snippet.language}
          </span>
          {snippet.isPublic && <span className="badge badge-green">public</span>}
        </div>
        <pre style={{
          background: 'var(--bg-input)',
          borderRadius: 'var(--r-sm)',
          padding: '8px 10px',
          fontSize: 11,
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-secondary)',
          overflow: 'hidden',
          maxHeight: 60,
          margin: 0,
        }}>
          {snippet.code?.substring(0, 200)}
        </pre>
        {snippet.tags?.length > 0 && (
          <div style={{ display: 'flex', gap: 4, marginTop: 8, flexWrap: 'wrap' }}>
            {snippet.tags.map(t => (
              <span key={t} className="badge badge-gray">{t}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CreateSnippetModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    title: '', description: '', code: '',
    language: 'javascript', tags: '', isPublic: false
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.code.trim()) { setError('Title and code are required'); return; }
    setLoading(true);
    try {
      const tags = form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [];
      await snippetsApi.create({ ...form, tags });
      onCreated();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create snippet');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title="New Snippet" onClose={onClose} maxWidth={620}>
      <form id="create-snippet-form" onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="snippet-title">Title</label>
            <input
              id="snippet-title"
              className="form-input"
              value={form.title}
              onChange={(e) => setForm(p => ({ ...p, title: e.target.value }))}
              placeholder="My Utility Function"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="snippet-lang">Language</label>
            <select
              id="snippet-lang"
              className="form-select"
              value={form.language}
              onChange={(e) => setForm(p => ({ ...p, language: e.target.value }))}
            >
              {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group" style={{ marginTop: 14 }}>
          <label className="form-label" htmlFor="snippet-code">Code</label>
          <textarea
            id="snippet-code"
            className="form-textarea"
            value={form.code}
            onChange={(e) => setForm(p => ({ ...p, code: e.target.value }))}
            placeholder="// Paste your code here..."
            style={{ minHeight: 180, fontFamily: 'var(--font-mono)', fontSize: 13 }}
            required
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, marginTop: 14, alignItems: 'end' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="snippet-tags">Tags (comma-separated)</label>
            <input
              id="snippet-tags"
              className="form-input"
              value={form.tags}
              onChange={(e) => setForm(p => ({ ...p, tags: e.target.value }))}
              placeholder="utils, async, lodash"
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-secondary)', paddingBottom: 10 }}>
            <input
              type="checkbox"
              checked={form.isPublic}
              onChange={(e) => setForm(p => ({ ...p, isPublic: e.target.checked }))}
            />
            Public
          </label>
        </div>
        {error && <div className="auth-error">{error}</div>}
        <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button id="create-snippet-submit" type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <span className="spinner" /> : 'Save Snippet'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function SnippetViewModal({ snippet, onClose, onDeleted }) {
  const color = langColors[snippet.language] || '#888';

  const handleDelete = async () => {
    if (!confirm('Delete this snippet?')) return;
    await snippetsApi.delete(snippet.id);
    onDeleted();
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(snippet.code);
  };

  return (
    <Modal title={snippet.title} onClose={onClose} maxWidth={680}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        <span className="badge badge-gray" style={{ borderLeft: `3px solid ${color}` }}>
          {snippet.language}
        </span>
        {snippet.isPublic && <span className="badge badge-green">public</span>}
        {snippet.tags?.map(t => <span key={t} className="badge badge-gray">{t}</span>)}
      </div>
      {snippet.description && (
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>{snippet.description}</p>
      )}
      <div style={{ position: 'relative' }}>
        <button
          id="snippet-copy-btn"
          className="btn btn-ghost btn-sm"
          onClick={handleCopy}
          style={{ position: 'absolute', top: 8, right: 8, zIndex: 1, fontSize: 12 }}
        >
          📋 Copy
        </button>
        <pre style={{
          background: 'var(--bg-input)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--r-md)',
          padding: '16px 14px',
          fontSize: 13,
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-primary)',
          overflow: 'auto',
          maxHeight: 400,
          margin: 0,
          lineHeight: 1.6,
        }}>
          <code>{snippet.code}</code>
        </pre>
      </div>
      <div style={{ display: 'flex', gap: 10, marginTop: 16, justifyContent: 'flex-end' }}>
        <button className="btn btn-danger btn-sm" onClick={handleDelete}>🗑 Delete</button>
        <button className="btn btn-ghost" onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}
