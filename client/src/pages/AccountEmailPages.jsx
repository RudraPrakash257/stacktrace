import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi } from '../api';
import './AuthPage.css';

const errorText = (err) =>
  err.response?.data?.errors?.[0]?.message || err.response?.data?.message || 'Something went wrong. Please try again.';

function AuthCard({ heading, children }) {
  return (
    <div className="auth-page">
      <div className="auth-glow" aria-hidden="true" />
      <div className="auth-card">
        <h1 className="auth-heading">{heading}</h1>
        {children}
        <p className="auth-footer-text"><Link to="/login" className="auth-link">Back to sign in</Link></p>
      </div>
    </div>
  );
}

/** A form with one field that shows the server's answer. */
function OneFieldForm({ id, label, button, onSubmit, ...inputProps }) {
  const [value, setValue] = useState('');
  const [state, setState] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    setState({ busy: true });
    try {
      const res = await onSubmit(value);
      setState({ done: res.data.message });
    } catch (err) {
      setState({ error: errorText(err) });
    }
  };

  if (state.done) return <p className="auth-subheading" role="status">{state.done}</p>;

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-group">
        <label className="form-label" htmlFor={id}>{label}</label>
        <input id={id} className="form-input" value={value} onChange={(e) => setValue(e.target.value)} required {...inputProps} />
      </div>
      {state.error && <div className="auth-error" role="alert">{state.error}</div>}
      <button
        type="submit"
        className="btn btn-primary w-full"
        style={{ marginTop: 24, justifyContent: 'center', padding: '12px 0' }}
        disabled={state.busy}
      >
        {button}
      </button>
    </form>
  );
}

export function ForgotPasswordPage() {
  return (
    <AuthCard heading="Reset your password">
      <OneFieldForm id="forgot-email" label="Email" button="Send reset link" type="email" autoComplete="email" onSubmit={authApi.forgotPassword} />
    </AuthCard>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  return (
    <AuthCard heading="Choose a new password">
      <OneFieldForm
        id="new-password"
        label="New password"
        button="Save password"
        type="password"
        autoComplete="new-password"
        onSubmit={(password) => authApi.resetPassword(params.get('token') || '', password)}
      />
    </AuthCard>
  );
}

// Kept outside the component: a link works once, and React runs effects twice in development
const verifications = new Map();
const verifyOnce = (token) => {
  if (!verifications.has(token)) verifications.set(token, authApi.verifyEmail(token));
  return verifications.get(token);
};

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [message, setMessage] = useState('Checking your link…');

  useEffect(() => {
    verifyOnce(token)
      .then(() => setMessage('Your email is verified.'))
      .catch((err) => setMessage(errorText(err)));
  }, [token]);

  return (
    <AuthCard heading="Verify your email">
      <p className="auth-subheading" role="status">{message}</p>
    </AuthCard>
  );
}
