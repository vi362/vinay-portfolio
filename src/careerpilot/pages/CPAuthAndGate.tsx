import { ArrowLeft, Clock, Compass, Lock, ShieldOff, Wrench } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { careerPilotApi, cpExtractError } from '../api/careerPilotApi';
import { useCareerPilotAuth } from '../contexts/CareerPilotAuthContext';
import { CP_BTN_PRIMARY, CP_BTN_SECONDARY, CP_CARD, CPField, CP_INPUT } from '../components/CPPrimitives';

export function CPGateScreen({
  reason,
  message,
}: {
  reason: 'DISABLED' | 'MAINTENANCE' | 'DIRECT_ACCESS_DISABLED' | 'SCHEDULED_OFFLINE';
  message: string;
}) {
  const Icon =
    reason === 'MAINTENANCE'
      ? Wrench
      : reason === 'SCHEDULED_OFFLINE'
      ? Clock
      : reason === 'DIRECT_ACCESS_DISABLED'
      ? ShieldOff
      : Lock;
  const title =
    reason === 'MAINTENANCE'
      ? 'Scheduled Maintenance'
      : reason === 'SCHEDULED_OFFLINE'
      ? 'Outside Scheduled Hours'
      : reason === 'DIRECT_ACCESS_DISABLED'
      ? 'Direct Access Restricted'
      : 'CareerPilot AI Disabled';

  return (
    <div className="min-h-screen bg-[#10141C] text-[#F5F6F8] flex items-center justify-center px-6 py-12">
      <div className={`${CP_CARD} max-w-md w-full p-8 text-center`}>
        <div className="mx-auto h-12 w-12 rounded-xl border border-[#2C3545] bg-[#10141C] flex items-center justify-center text-[#9AA5B5]">
          <Icon className="w-6 h-6" />
        </div>
        <h1 className="mt-5 text-xl font-semibold text-[#F5F6F8]">{title}</h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#9AA5B5]">{message}</p>
        <div className="mt-7 flex justify-center">
          <Link to="/" className={CP_BTN_SECONDARY}>
            <ArrowLeft className="w-4 h-4" />
            Return to Portfolio
          </Link>
        </div>
      </div>
    </div>
  );
}

export function CPAuthScreen({ initialMode = 'login' }: { initialMode?: 'login' | 'register' }) {
  const { setUser } = useCareerPilotAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (mode === 'forgot') {
        const msg = await careerPilotApi.auth.forgotPassword(email);
        setNotice(msg);
      } else if (mode === 'register') {
        const u = await careerPilotApi.auth.register({ email, password, fullName });
        setUser(u);
      } else {
        const u = await careerPilotApi.auth.login({ email, password });
        setUser(u);
      }
    } catch (err) {
      setError(cpExtractError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#10141C] text-[#F5F6F8] flex flex-col">
      <header className="h-16 border-b border-[#262E3D] px-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-[#527FBD] flex items-center justify-center text-[#F5F6F8]">
            <Compass className="w-4 h-4" strokeWidth={2.2} />
          </div>
          <span className="font-semibold tracking-tight text-sm">CareerPilot AI</span>
        </div>
        <Link to="/" className="text-xs text-[#9AA5B5] hover:text-[#F5F6F8] inline-flex items-center gap-1.5 transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Portfolio
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center">
            <h1 className="text-2xl font-semibold tracking-tight">
              {mode === 'login'
                ? 'Sign in to CareerPilot AI'
                : mode === 'register'
                ? 'Create your private workspace'
                : 'Reset password'}
            </h1>
            <p className="mt-2 text-sm text-[#9AA5B5]">
              Discover. Match. Apply. Track. Grow.
            </p>
          </div>

          <form onSubmit={handleSubmit} className={`${CP_CARD} p-6 space-y-4`}>
            {error && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                {error}
              </div>
            )}
            {notice && (
              <div className="rounded-lg border border-[#527FBD]/40 bg-[#527FBD]/10 px-3.5 py-2.5 text-xs text-[#F5F6F8]">
                {notice}
              </div>
            )}

            {mode === 'register' && (
              <CPField label="Full Name">
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your name"
                  className={CP_INPUT}
                />
              </CPField>
            )}

            <CPField label="Email Address">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className={CP_INPUT}
              />
            </CPField>

            {mode !== 'forgot' && (
              <CPField label="Password" hint={mode === 'register' ? 'Minimum 8 characters' : undefined}>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  className={CP_INPUT}
                />
              </CPField>
            )}

            <button type="submit" disabled={busy} className={`${CP_BTN_PRIMARY} w-full`}>
              {busy
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                ? 'Create Account'
                : 'Request Recovery Info'}
            </button>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9AA5B5]">
              {mode === 'login' ? (
                <>
                  <button type="button" onClick={() => { setMode('register'); setError(''); setNotice(''); }} className="hover:text-[#F5F6F8] cursor-pointer">
                    Create an account
                  </button>
                  <button type="button" onClick={() => { setMode('forgot'); setError(''); setNotice(''); }} className="hover:text-[#F5F6F8] cursor-pointer">
                    Forgot password?
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => { setMode('login'); setError(''); setNotice(''); }} className="hover:text-[#F5F6F8] cursor-pointer">
                  Already have an account? Sign in
                </button>
              )}
            </div>
          </form>

          <p className="text-center text-[11px] leading-relaxed text-[#6B7689]">
            Isolated authentication &amp; encrypted password hashing. Your career profile, resumes, and applications are private to your account and separate from the portfolio admin panel.
          </p>
        </div>
      </main>
    </div>
  );
}
