import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Brand } from '../components/NavBar';
import { Button, ErrorNotice, Field } from '../components/ui';

function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Brand className="text-2xl" />
        <div>
          <div className="ticket mb-10 flex w-[26rem] max-w-full rotate-[-4deg] text-ink shadow-2xl" style={{ '--stub-width': '7rem' } as React.CSSProperties}>
            <div className="flex-1 p-6">
              <p className="text-sm font-semibold text-cat-concert">Find your crowd</p>
              <p className="font-display text-3xl leading-tight font-extrabold">Your next plan is live</p>
              <p className="mt-2 text-ink-soft">Pick a date. Claim a seat.</p>
            </div>
            <div className="ticket-perforation my-3" />
            <div className="flex w-[7rem] flex-col items-center justify-center bg-stub/30">
              <p className="font-display text-2xl font-extrabold">LIVE</p>
              <p className="text-xs text-ink-soft">events</p>
            </div>
          </div>
          <p className="max-w-sm text-lg text-white/75">Discover what is happening, meet the moment, and keep every ticket organized.</p>
        </div>
        <p className="text-sm text-white/40">Discover. Book. Show up.</p>
      </aside>
      <main className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <Brand className="mb-8 lg:hidden" />
          <h1 className="text-4xl font-extrabold">{title}</h1>
          <p className="mt-2 mb-8 text-ink-soft">{subtitle}</p>
          {children}
          <p className="mt-6 text-ink-soft">{footer}</p>
        </div>
      </main>
    </div>
  );
}

const errorText = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to book tickets and see your bookings."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-semibold text-ultra underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Field label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </Button>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState<ApiError | string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });
  const fieldError = (name: string) => (error instanceof ApiError ? error.details?.find((d) => d.field === name)?.message : undefined);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await register(form.name, form.email, form.password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err : errorText(err));
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes a few seconds, then you can book."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-ultra underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name" autoComplete="name" value={form.name} onChange={set('name')} required error={fieldError('name')} />
        <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} required error={fieldError('email')} />
        <Field label="Password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} required hint="At least 8 characters." error={fieldError('password')} />
        {error && <ErrorNotice>{typeof error === 'string' ? error : error.message}</ErrorNotice>}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </AuthShell>
  );
}
