'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { GoogleAuthProvider, OAuthProvider, signInWithPopup } from 'firebase/auth';
import { getFirebaseAuth, isFirebaseClientConfigured } from '@/lib/firebase/client';
import type { BusinessSettings } from '@/types/database';
import { CheckCircle2, Sparkles } from 'lucide-react';

interface RegistrationFormProps {
  isEmbed?: boolean;
}

export default function RegistrationForm({ isEmbed = false }: RegistrationFormProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [oauthPrefilled, setOauthPrefilled] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [city, setCity] = useState('');
  const [customData, setCustomData] = useState<Record<string, string>>({});
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [marketingAccepted, setMarketingAccepted] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/register')
      .then((r) => r.json())
      .then((data) => {
        if (data.settings) setSettings(data.settings);
      })
      .catch(() => {});
  }, []);

  // Auto-resize postMessage for iframe embed
  useEffect(() => {
    if (!isEmbed) return;
    const sendHeight = () => {
      if (containerRef.current) {
        window.parent.postMessage(
          { type: 'GC_EMBED_RESIZE', height: containerRef.current.scrollHeight + 24 },
          '*'
        );
      }
    };
    sendHeight();
    const observer = new ResizeObserver(sendHeight);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [isEmbed, settings, oauthPrefilled, error]);

  const handleOAuth = async (providerName: 'google' | 'apple') => {
    setError('');
    if (isFirebaseClientConfigured()) {
      const auth = getFirebaseAuth();
      if (auth) {
        try {
          const provider =
            providerName === 'google'
              ? new GoogleAuthProvider()
              : new OAuthProvider('apple.com');
          const cred = await signInWithPopup(auth, provider);
          const idToken = await cred.user.getIdToken();
          await fetch('/api/auth/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken }),
          });
          const parts = (cred.user.displayName || '').split(' ');
          setFirstName(parts[0] || '');
          setLastName(parts.slice(1).join(' ') || '');
          setEmail(cred.user.email || '');
          setOauthPrefilled(true);
          return;
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Errore OAuth Firebase.');
          return;
        }
      }
    }

    // Demo OAuth pre-fill simulation in development
    setFirstName(providerName === 'google' ? 'Luca' : 'Elena');
    setLastName(providerName === 'google' ? 'Bianchi' : 'Verdi');
    setEmail(providerName === 'google' ? 'luca.bianchi@gmail.com' : 'elena.verdi@icloud.com');
    setOauthPrefilled(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          email,
          phone,
          birth_date: birthDate || null,
          city,
          custom_data: customData,
          privacy_accepted: privacyAccepted,
          marketing_accepted: marketingAccepted,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Errore durante la registrazione.');
        setLoading(false);
        return;
      }

      if (isEmbed) {
        window.parent.postMessage({ type: 'GC_EMBED_REGISTERED', profile: data.profile }, '*');
        window.top ? (window.top.location.href = '/app') : router.push('/app');
      } else {
        router.push('/app');
      }
    } catch {
      setError('Errore di rete. Riprova.');
      setLoading(false);
    }
  };

  const primaryColor = settings?.primary_color || '#2563eb';
  const fields = settings?.registration_fields;

  return (
    <div
      ref={containerRef}
      className={`relative w-full max-w-md mx-auto bg-white rounded-2xl shadow-lg border border-slate-100 overflow-hidden ${
        isEmbed ? 'my-0' : 'my-8'
      }`}
    >
      {settings?.logo_url ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden z-0"
        >
          <img
            src={settings.logo_url}
            alt=""
            style={{
              width: `${settings.bg_logo_size ?? 260}px`,
              opacity: (settings.bg_logo_opacity ?? 10) / 100,
            }}
            className="object-contain select-none"
          />
        </div>
      ) : null}
      <div className="relative z-10 p-6 text-white text-center" style={{ backgroundColor: primaryColor }}>
        {settings?.logo_url ? (
          <img
            src={settings.logo_url}
            alt={settings.business_name}
            className="h-12 w-12 rounded-xl mx-auto mb-2 object-cover bg-white p-1"
          />
        ) : null}
        <h1 className="text-xl font-bold">{settings?.business_name || 'Programma Fedeltà'}</h1>
        <p className="text-sm opacity-90 mt-1">Registrati gratis e ottieni la tua tessera digitale</p>
        {settings && settings.welcome_bonus_points > 0 && (
          <div className="inline-flex items-center gap-1.5 mt-3 px-3 py-1 rounded-full bg-white/20 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />+{settings.welcome_bonus_points} punti di benvenuto
          </div>
        )}
      </div>

      <div className="relative z-10 p-6 space-y-5">
        {!oauthPrefilled ? (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => handleOAuth('google')}
              className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 font-medium text-sm text-slate-700 transition"
            >
              <span>Continua con Google</span>
            </button>
            <button
              type="button"
              onClick={() => handleOAuth('apple')}
              className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 font-medium text-sm text-white transition"
            >
              <span>Continua con Apple</span>
            </button>
            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-slate-200" />
              <span className="flex-shrink mx-3 text-xs text-slate-400 uppercase">oppure</span>
              <div className="flex-grow border-t border-slate-200" />
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Dati precompilati per <strong>{firstName} {lastName}</strong> ({email}). Completa i campi richiesti qui sotto.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!oauthPrefilled && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Nome *</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Mario"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Cognome *</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Rossi"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="mario.rossi@email.it"
                />
              </div>
            </>
          )}

          {fields?.phone.enabled && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Telefono {fields.phone.required ? '*' : ''}
              </label>
              <input
                type="tel"
                required={fields.phone.required}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="+39 333 1234567"
              />
            </div>
          )}

          {fields?.birth_date.enabled && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Data di nascita {fields.birth_date.required ? '*' : ''}
              </label>
              <input
                type="date"
                required={fields.birth_date.required}
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          {fields?.city.enabled && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Città {fields.city.required ? '*' : ''}
              </label>
              <input
                type="text"
                required={fields.city.required}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Milano"
              />
            </div>
          )}

          {fields?.custom_fields?.map((cf) => (
            <div key={cf.id}>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {cf.label} {cf.required ? '*' : ''}
              </label>
              <input
                type={cf.type === 'number' ? 'number' : cf.type === 'date' ? 'date' : 'text'}
                required={cf.required}
                value={customData[cf.id] || ''}
                onChange={(e) => setCustomData((prev) => ({ ...prev, [cf.id]: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          ))}

          <div className="space-y-2.5 pt-2">
            <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={privacyAccepted}
                onChange={(e) => setPrivacyAccepted(e.target.checked)}
                className="mt-0.5 rounded border-slate-300"
              />
              <span>
                {settings?.privacy_policy_text ||
                  'Acconsento al trattamento dei dati personali (obbligatorio).'} *
              </span>
            </label>
            <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={marketingAccepted}
                onChange={(e) => setMarketingAccepted(e.target.checked)}
                className="mt-0.5 rounded border-slate-300"
              />
              <span>Desidero ricevere promozioni, buoni sconto e novità via email/push.</span>
            </label>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 text-red-700 text-xs border border-red-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl text-white font-semibold text-sm shadow-sm hover:opacity-95 transition disabled:opacity-60"
            style={{ backgroundColor: primaryColor }}
          >
            {loading ? 'Attivazione tessera...' : 'Attiva la mia Tessera Fedeltà'}
          </button>
        </form>
      </div>
    </div>
  );
}
