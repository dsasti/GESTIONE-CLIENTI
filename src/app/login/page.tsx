'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  GoogleAuthProvider,
  OAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { getFirebaseAuth, isFirebaseClientConfigured } from '@/lib/firebase/client';
import { ShieldCheck, User, LogIn } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isDev = process.env.NODE_ENV === 'development';

  const handleDemoLogin = async (role: 'admin' | 'customer') => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      if (!res.ok) {
        setError('Impossibile effettuare il login demo.');
        setLoading(false);
        return;
      }
      router.push(role === 'admin' ? '/admin' : '/app');
      router.refresh();
    } catch {
      setError('Errore di rete.');
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (isFirebaseClientConfigured()) {
      const auth = getFirebaseAuth();
      if (auth) {
        try {
          const cred = await signInWithEmailAndPassword(auth, email, password);
          const idToken = await cred.user.getIdToken();
          const sessionRes = await fetch('/api/auth/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken }),
          });
          const sessionData = await sessionRes.json();
          const params = new URLSearchParams(window.location.search);
          window.location.href = params.get('redirect') || (sessionData.isAdmin ? '/admin' : '/app');
          return;
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Credenziali non valide.');
          setLoading(false);
          return;
        }
      }
    }

    setError('Configura Firebase in .env.local oppure usa il Login Rapido Demo qui sotto.');
    setLoading(false);
  };

  const handleOAuth = async (providerName: 'google' | 'apple') => {
    if (!isFirebaseClientConfigured()) {
      setError('OAuth richiede Firebase configurato. Usa il Login Rapido Demo in sviluppo.');
      return;
    }
    const auth = getFirebaseAuth();
    if (!auth) return;
    try {
      const provider =
        providerName === 'google'
          ? new GoogleAuthProvider()
          : new OAuthProvider('apple.com');
      const cred = await signInWithPopup(auth, provider);
      const idToken = await cred.user.getIdToken();
      const sessionRes = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const sessionData = await sessionRes.json();
      const params = new URLSearchParams(window.location.search);
      window.location.href = params.get('redirect') || (sessionData.isAdmin ? '/admin' : '/app');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore autenticazione OAuth.');
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-100 p-6 space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900">Accedi</h1>
          <p className="text-sm text-slate-500 mt-1">
            Entra nella tua tessera fedeltà o nella console admin
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => handleOAuth('google')}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 font-medium text-sm text-slate-700 transition"
          >
            Continua con Google
          </button>
          <button
            type="button"
            onClick={() => handleOAuth('apple')}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 font-medium text-sm text-white transition"
          >
            Continua con Apple
          </button>
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              placeholder="nome@email.it"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              placeholder="••••••••"
            />
          </div>
          {error && (
            <div className="p-3 rounded-lg bg-red-50 text-red-700 text-xs border border-red-200">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
          >
            <LogIn className="w-4 h-4" />
            Accedi con Email
          </button>
        </form>

        {isDev && (
          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <p className="text-xs font-semibold text-amber-700 uppercase tracking-wider text-center">
              Login Rapido Demo (Solo Sviluppo)
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleDemoLogin('customer')}
                disabled={loading}
                className="py-2.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <User className="w-4 h-4" />
                Demo Cliente
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin('admin')}
                disabled={loading}
                className="py-2.5 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <ShieldCheck className="w-4 h-4" />
                Demo Admin
              </button>
            </div>
          </div>
        )}

        <p className="text-center text-xs text-slate-500">
          Non hai ancora una tessera?{' '}
          <Link href="/register" className="text-blue-600 font-medium hover:underline">
            Registrati ora
          </Link>
        </p>
      </div>
    </main>
  );
}
