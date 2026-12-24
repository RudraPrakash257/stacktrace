import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { usersApi } from '../api';
import './TasksPage.css';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    bio: user?.bio || '',
    location: user?.location || '',
    githubUrl: user?.githubUrl || '',
    websiteUrl: user?.websiteUrl || '',
  });
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  // Password change
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    setError('');
    try {
      const res = await usersApi.updateMe(form);
      updateUser(res.data.data.user);
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError('Passwords do not match');
      return;
    }
    setPwLoading(true);
    setPwError('');
    setPwSuccess(false);
    try {
      await usersApi.changePassword(pwForm);
      setPwSuccess(true);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwError(err.response?.data?.message || 'Failed to change password');
    } finally {
      setPwLoading(false);
    }
  };

  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  return (
    <div className="tasks-page page-enter" style={{ maxWidth: 680 }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 24px' }}>
        Profile
      </h1>

      {/* Avatar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 28 }}>
        <div style={{
          width: 72, height: 72,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--accent), #a855f7)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 24, fontWeight: 700, color: '#fff',
          flexShrink: 0,
          overflow: 'hidden',
        }}>
          {user?.avatar ? <img src={user.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initials}
        </div>
        <div>
          <div style={{ fontWeight: 600, fontSize: 18, color: 'var(--text-primary)' }}>{user?.name}</div>
          <div style={{ fontSize: 14, color: 'var(--text-muted)' }}>{user?.email}</div>
          <div className="badge badge-purple" style={{ marginTop: 6, fontSize: 11 }}>{user?.role || 'user'}</div>
        </div>
      </div>

      {/* Profile form */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 20 }}>
          Personal Information
        </h2>
        <form id="profile-form" onSubmit={handleSaveProfile}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="profile-name">Full name</label>
              <input
                id="profile-name"
                className="form-input"
                value={form.name}
                onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="profile-location">Location</label>
              <input
                id="profile-location"
                className="form-input"
                value={form.location}
                onChange={(e) => setForm(p => ({ ...p, location: e.target.value }))}
                placeholder="San Francisco, CA"
              />
            </div>
          </div>
          <div className="form-group" style={{ marginTop: 14 }}>
            <label className="form-label" htmlFor="profile-bio">Bio</label>
            <textarea
              id="profile-bio"
              className="form-textarea"
              value={form.bio}
              onChange={(e) => setForm(p => ({ ...p, bio: e.target.value }))}
              placeholder="Tell your team about yourself..."
              style={{ minHeight: 80 }}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 14 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="profile-github">GitHub URL</label>
              <input
                id="profile-github"
                className="form-input"
                value={form.githubUrl}
                onChange={(e) => setForm(p => ({ ...p, githubUrl: e.target.value }))}
                placeholder="https://github.com/..."
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="profile-website">Website</label>
              <input
                id="profile-website"
                className="form-input"
                value={form.websiteUrl}
                onChange={(e) => setForm(p => ({ ...p, websiteUrl: e.target.value }))}
                placeholder="https://yoursite.com"
              />
            </div>
          </div>
          {error && <div className="auth-error">{error}</div>}
          {success && (
            <div style={{
              marginTop: 12, padding: '10px 14px',
              background: 'var(--success-subtle)',
              border: '1px solid rgba(16,185,129,0.25)',
              borderRadius: 'var(--r-md)',
              color: 'var(--success)', fontSize: 13,
            }}>
              Profile updated successfully ✓
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
            <button id="save-profile-btn" type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <span className="spinner" /> : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Change Password */}
      <div className="card">
        <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 20 }}>
          Change Password
        </h2>
        <form id="change-password-form" onSubmit={handleChangePassword}>
          <div className="form-group">
            <label className="form-label" htmlFor="pw-current">Current password</label>
            <input
              id="pw-current"
              className="form-input"
              type="password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm(p => ({ ...p, currentPassword: e.target.value }))}
              required
              autoComplete="current-password"
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 14 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="pw-new">New password</label>
              <input
                id="pw-new"
                className="form-input"
                type="password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm(p => ({ ...p, newPassword: e.target.value }))}
                required
                autoComplete="new-password"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="pw-confirm">Confirm new password</label>
              <input
                id="pw-confirm"
                className="form-input"
                type="password"
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm(p => ({ ...p, confirmPassword: e.target.value }))}
                required
                autoComplete="new-password"
              />
            </div>
          </div>
          {pwError && <div className="auth-error">{pwError}</div>}
          {pwSuccess && (
            <div style={{
              marginTop: 12, padding: '10px 14px',
              background: 'var(--success-subtle)',
              border: '1px solid rgba(16,185,129,0.25)',
              borderRadius: 'var(--r-md)',
              color: 'var(--success)', fontSize: 13,
            }}>
              Password changed successfully ✓
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
            <button id="change-password-btn" type="submit" className="btn btn-primary" disabled={pwLoading}>
              {pwLoading ? <span className="spinner" /> : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
