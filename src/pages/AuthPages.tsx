import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Loader2, Lock, Mail, Phone, Sparkles, User } from 'lucide-react';
import { z } from 'zod';
import { IMG } from '../data/seedData';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { api } from '../services/api';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const signupSchema = z.object({
  fullName: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().min(8, 'Enter a valid phone number'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-ivory-100 px-4 pb-16 pt-28 sm:px-6">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-gold-300/40 bg-white shadow-luxury-lg lg:grid-cols-12">
        {/* Visual Side */}
        <div className="relative hidden flex-col justify-between bg-navy-950 p-10 text-white lg:col-span-5 lg:flex">
          <img src={IMG.weddingRoyal} alt="Luxury wedding mandap" className="absolute inset-0 h-full w-full object-cover opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-b from-navy-950/75 via-navy-950/55 to-navy-950/95" />
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-navy-950/60 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-200">
              <Sparkles className="h-3.5 w-3.5 text-gold-400" /> EventEase Client Atelier
            </div>
            <h2 className="mt-6 font-serif text-4xl font-semibold leading-tight">
              Your private gateway to timeless celebrations.
            </h2>
          </div>
          <div className="relative z-10 border-t border-white/15 pt-5 text-xs text-ivory-200/80">
            Manage bookings, curate wishlists, verify Razorpay test payments, and download official invoices in one serene workspace.
          </div>
        </div>

        {/* Form Side */}
        <div className="p-8 sm:p-12 lg:col-span-7">
          <h1 className="font-serif text-4xl font-semibold text-navy-900">{title}</h1>
          <p className="mt-2 text-sm text-navy-600">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { signIn, isLiveSupabase } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      toast.error('Validation error', parsed.error.issues[0].message);
      return;
    }
    try {
      setBusy(true);
      const profile = await signIn(email, password);
      toast.success(`Welcome back, ${profile.full_name.split(' ')[0]}!`);
      if (from) return navigate(from, { replace: true });
      if (profile.role === 'admin') navigate('/dashboard/admin');
      else if (profile.role === 'organizer') navigate('/dashboard/organizer');
      else navigate('/dashboard/customer');
    } catch (err) {
      toast.error('Sign in failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const quickFill = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('EventEase@123');
  };

  return (
    <AuthShell title="Welcome Back" subtitle="Sign in to access your EventEase dashboard and bookings.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="luxury-label">Email Address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-navy-600/60" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="luxury-input pl-10"
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="luxury-label">Password</label>
            <Link to="/forgot-password" className="text-xs font-semibold text-gold-700 hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-navy-600/60" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="luxury-input pl-10"
              placeholder="••••••••"
            />
          </div>
        </div>

        <button type="submit" disabled={busy} className="btn-gold w-full">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
          Sign In
        </button>
      </form>

      {!isLiveSupabase && (
        <div className="mt-7 rounded-2xl border border-gold-300/60 bg-ivory-100 p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-800">
            Quick Preview Accounts (Password: EventEase@123)
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => quickFill('aarav@eventease.in')} className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-navy-900 shadow-sm ring-1 ring-ivory-300 hover:ring-gold-500">
              Customer: Aarav
            </button>
            <button type="button" onClick={() => quickFill('ananya@eventease.in')} className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-navy-900 shadow-sm ring-1 ring-ivory-300 hover:ring-gold-500">
              Organizer: Ananya
            </button>
            <button type="button" onClick={() => quickFill('admin@eventease.in')} className="rounded-full bg-navy-900 px-3.5 py-1.5 text-xs font-semibold text-gold-200 hover:bg-navy-800">
              Admin: Vikramaditya
            </button>
          </div>
        </div>
      )}

      <p className="mt-6 text-center text-sm text-navy-600">
        New to EventEase?{' '}
        <Link to="/signup" className="font-semibold text-gold-700 hover:underline">
          Create your account
        </Link>
      </p>
    </AuthShell>
  );
}

export function SignUpPage() {
  const { signUp } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ fullName: '', email: '', phone: '', city: 'Mumbai', password: '' });
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = signupSchema.safeParse(form);
    if (!parsed.success) {
      toast.error('Validation error', parsed.error.issues[0].message);
      return;
    }
    try {
      setBusy(true);
      await signUp(form);
      toast.success('Welcome to EventEase!', 'Your client account is ready.');
      navigate('/dashboard/customer');
    } catch (err) {
      toast.error('Sign up failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create Account" subtitle="Join EventEase to design, book, and manage unforgettable celebrations.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="luxury-label">Full Name</label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-navy-600/60" />
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="luxury-input pl-10"
                placeholder="Aarav Mehta"
              />
            </div>
          </div>
          <div>
            <label className="luxury-label">Phone</label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-navy-600/60" />
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="luxury-input pl-10"
                placeholder="+91 98201 00000"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="luxury-label">Email Address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-navy-600/60" />
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="luxury-input pl-10"
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div>
          <label className="luxury-label">Password</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-navy-600/60" />
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="luxury-input pl-10"
              placeholder="Minimum 6 characters"
            />
          </div>
        </div>

        <button type="submit" disabled={busy} className="btn-gold w-full">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Create Account
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-navy-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-gold-700 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setBusy(true);
      const msg = await api.resetPassword(email);
      setSentMessage(msg);
      toast.success('Reset requested', msg);
    } catch (err) {
      toast.error('Reset failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Reset Password" subtitle="Enter your account email and we will send recovery instructions.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="luxury-label">Registered Email</label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-navy-600/60" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="luxury-input pl-10"
              placeholder="you@example.com"
            />
          </div>
        </div>
        {sentMessage && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
            {sentMessage}
          </div>
        )}
        <button type="submit" disabled={busy} className="btn-gold w-full">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          Send Reset Link
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-navy-600">
        Remembered your password?{' '}
        <Link to="/login" className="font-semibold text-gold-700 hover:underline">
          Back to Sign In
        </Link>
      </p>
    </AuthShell>
  );
}
