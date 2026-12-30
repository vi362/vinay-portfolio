import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/authApi';
import { extractApiError } from '../../api/axiosInstance';
import { useAuth } from '../../contexts/AuthContext';
import { Field, INPUT_CLS } from '../components/AdminPrimitives';

export function AdminLoginPage() {
  const { user, loading, login, setup } = useAuth();
  const navigate = useNavigate();

  const [checkingSetup, setCheckingSetup] = useState(true);
  const [initialized, setInitialized] = useState(true);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('Vinay Kumar');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    authApi
      .getSetupStatus()
      .then((res) => {
        setInitialized(res.initialized);
        if (res.suggestedEmail) setEmail(res.suggestedEmail);
      })
      .catch(() => setInitialized(true))
      .finally(() => setCheckingSetup(false));
  }, []);

  if (!loading && user) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!initialized && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setSubmitting(true);
    try {
      if (!initialized) {
        await setup(email.trim(), password, displayName.trim());
      } else {
        await login(email.trim(), password);
      }
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Authentication failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center items-center px-5 py-12">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink transition-colors mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to public portfolio
        </Link>

        <div className="rounded-2xl border border-line bg-surface p-7 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2.5">
            {initialized ? (
              <Lock className="w-5 h-5 text-accent" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-accent" aria-hidden="true" />
            )}
            <h1 className="font-display text-xl font-bold text-ink">
              {checkingSetup
                ? 'Checking access...'
                : initialized
                ? 'Owner Sign In'
                : 'Initialize Owner Account'}
            </h1>
          </div>

          <p className="mt-2 text-xs text-muted leading-relaxed">
            {initialized
              ? 'Sign in with your administrator credentials to manage published and draft portfolio content.'
              : 'No admin password is hardcoded in source code. Set your private owner password once to lock the Admin Control Panel.'}
          </p>

          {!checkingSetup && (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {!initialized && (
                <Field label="Owner Name">
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className={INPUT_CLS}
                  />
                </Field>
              )}

              <Field label="Admin Email">
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={INPUT_CLS}
                />
              </Field>

              <Field label="Password">
                <input
                  type="password"
                  required
                  autoComplete={initialized ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className={INPUT_CLS}
                />
              </Field>

              {!initialized && (
                <Field label="Confirm Password">
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className={INPUT_CLS}
                  />
                </Field>
              )}

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-lg bg-accent text-accent-ink text-sm font-semibold hover:bg-accent-hover disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Please wait...'
                  : initialized
                  ? 'Sign In to Admin Panel'
                  : 'Create Owner Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
