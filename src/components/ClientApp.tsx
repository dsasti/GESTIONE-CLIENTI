'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import type {
  BusinessSettings,
  Coupon,
  CouponRedemption,
  GiftCard,
  NewsPost,
  PointTransaction,
  Profile,
} from '@/types/database';
import {
  CreditCard,
  Ticket,
  Gift,
  Bell,
  LogOut,
  Share,
  Smartphone,
  CheckCircle2,
} from 'lucide-react';

type ClientTab = 'card' | 'coupons' | 'giftcards' | 'news';

export default function ClientApp() {
  const router = useRouter();
  const [tab, setTab] = useState<ClientTab>('card');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [user, setUser] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [transactions, setTransactions] = useState<PointTransaction[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [redemptions, setRedemptions] = useState<CouponRedemption[]>([]);
  const [giftCards, setGiftCards] = useState<GiftCard[]>([]);
  const [news, setNews] = useState<NewsPost[]>([]);

  const [showIosGuide, setShowIosGuide] = useState(false);
  const [pushStatus, setPushStatus] = useState<'idle' | 'enabled' | 'unsupported'>('idle');

  useEffect(() => {
    // Register Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    // Detect iOS Safari not in standalone mode
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    if (isIos && !isStandalone) {
      setShowIosGuide(true);
    }

    const params = new URLSearchParams(window.location.search);
    const previewId = params.get('previewUserId');
    const meUrl = previewId ? `/api/app/me?previewUserId=${encodeURIComponent(previewId)}` : '/api/app/me';

    fetch(meUrl)
      .then(async (r) => {
        if (r.status === 401) {
          router.push('/login');
          return null;
        }
        const data = await r.json();
        if (!r.ok) {
          setErrorMsg(data.error || 'Errore nel caricamento della tessera.');
          setLoading(false);
          return null;
        }
        return data;
      })
      .then((data) => {
        if (!data) return;
        if (!data.user) {
          setErrorMsg('Profilo cliente non trovato.');
          setLoading(false);
          return;
        }
        setUser(data.user);
        setSettings(data.settings);
        setTransactions(data.transactions || []);
        setCoupons(data.coupons || []);
        setRedemptions(data.redemptions || []);
        setGiftCards(data.giftCards || []);
        setNews(data.news || []);
        setLoading(false);
      })
      .catch(() => {
        setErrorMsg('Errore di rete durante il caricamento.');
        setLoading(false);
      });
  }, [router]);

  const handleEnablePush = async () => {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      setPushStatus('unsupported');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return;

    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidKey || vapidKey.includes('your-vapid')) {
      setPushStatus('enabled');
      return;
    }

    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: vapidKey,
    });
    await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sub.toJSON()),
    });
    setPushStatus('enabled');
  };

  const handleLogout = async () => {
    await fetch('/api/auth/demo', { method: 'DELETE' });
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
        Caricamento tessera...
      </div>
    );
  }

  if (errorMsg || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center space-y-4">
        <p className="text-sm text-red-600 font-medium">
          {errorMsg || 'Sessione non valida.'}
        </p>
        <button
          onClick={() => router.push('/login')}
          className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
        >
          Torna al Login
        </button>
      </div>
    );
  }

  const primaryColor = settings?.primary_color || '#2563eb';

  return (
    <div className="min-h-screen bg-slate-50 pb-24 max-w-md mx-auto relative shadow-xl border-x border-slate-100">
      {/* Header */}
      <header
        className="px-5 pt-6 pb-8 text-white rounded-b-3xl shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        <div className="flex justify-between items-center">
          <div>
            <p className="text-xs opacity-80">{settings?.business_name || 'Programma Fedeltà'}</p>
            <h1 className="text-lg font-bold">
              Ciao, {user.first_name} {user.last_name}
            </h1>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 rounded-full bg-white/15 hover:bg-white/25 transition"
            title="Esci"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 flex items-baseline justify-between bg-white/15 rounded-2xl p-4 backdrop-blur-sm">
          <div>
            <p className="text-xs uppercase tracking-wider opacity-80">Saldo Punti</p>
            <p className="text-3xl font-extrabold">{user.points_balance} pt</p>
          </div>
          <span className="font-mono text-xs bg-white/20 px-2.5 py-1 rounded-lg">
            {user.card_code}
          </span>
        </div>
      </header>

      {/* iOS Install Guide Banner */}
      {showIosGuide && (
        <div className="mx-4 mt-4 p-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-start gap-2.5">
          <Smartphone className="w-5 h-5 shrink-0 text-blue-600 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold">Installa su iPhone per le notifiche Push</p>
            <p className="mt-0.5 opacity-90">
              Tocca <Share className="w-3.5 h-3.5 inline mx-0.5" /> in basso e scegli{' '}
              <strong>&quot;Aggiungi alla schermata Home&quot;</strong>.
            </p>
          </div>
          <button onClick={() => setShowIosGuide(false)} className="text-blue-600 font-bold">
            ✕
          </button>
        </div>
      )}

      {/* Main Tab Content */}
      <div className="p-4 space-y-5">
        {tab === 'card' && (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col items-center text-center shadow-sm">
              <p className="text-xs font-medium text-slate-500 mb-3">
                Mostra questo QR Code in cassa
              </p>
              <div className="p-3 bg-white rounded-2xl border border-slate-100 shadow-inner">
                <QRCodeSVG value={user.card_code} size={170} />
              </div>
              <p className="mt-3 font-mono font-bold text-base tracking-widest text-slate-800">
                {user.card_code}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <h2 className="font-bold text-sm text-slate-900">Ultimi Movimenti</h2>
              {transactions.length === 0 ? (
                <p className="text-xs text-slate-400">Nessun movimento registrato.</p>
              ) : (
                transactions.slice(0, 10).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex justify-between items-center py-2 border-b border-slate-100 last:border-0 text-sm"
                  >
                    <div>
                      <p className="font-medium text-slate-800">{tx.description}</p>
                      <p className="text-xs text-slate-400">
                        {new Date(tx.created_at).toLocaleDateString('it-IT')}
                      </p>
                    </div>
                    <span
                      className={`font-bold ${
                        tx.amount >= 0 ? 'text-emerald-600' : 'text-amber-600'
                      }`}
                    >
                      {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} pt
                    </span>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {tab === 'coupons' && (
          <div className="space-y-3">
            <h2 className="font-bold text-base text-slate-900">I tuoi Buoni Sconto</h2>
            {coupons.map((c) => {
              const isUsed = redemptions.some((r) => r.coupon_id === c.id);
              const isExpired = c.valid_until && new Date(c.valid_until) < new Date();
              const status = isUsed ? 'Usato' : isExpired || !c.is_active ? 'Scaduto' : 'Attivo';
              return (
                <div
                  key={c.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 flex justify-between items-center gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100">
                        {c.code}
                      </span>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                          status === 'Attivo'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {status}
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-900 mt-1">{c.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{c.description}</p>
                  </div>
                  {status === 'Attivo' && <QRCodeSVG value={c.code} size={56} />}
                </div>
              );
            })}
          </div>
        )}

        {tab === 'giftcards' && (
          <div className="space-y-3">
            <h2 className="font-bold text-base text-slate-900">Le tue Gift Card</h2>
            {giftCards.length === 0 ? (
              <p className="text-xs text-slate-500 bg-white p-4 rounded-2xl border border-slate-200">
                Nessuna Gift Card associata al tuo account.
              </p>
            ) : (
              giftCards.map((gc) => (
                <div
                  key={gc.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 flex justify-between items-center gap-4"
                >
                  <div>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                      {gc.code}
                    </span>
                    <p className="text-xs text-slate-500 mt-2">Credito Residuo</p>
                    <p className="text-2xl font-extrabold text-slate-900">
                      {gc.remaining_balance.toFixed(2)} €
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Su {gc.initial_balance.toFixed(2)} € iniziali
                    </p>
                  </div>
                  <QRCodeSVG value={gc.code} size={72} />
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'news' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-sm text-slate-900">Notifiche Push</p>
                <p className="text-xs text-slate-500">Ricevi offerte e punti bonus</p>
              </div>
              {pushStatus === 'enabled' ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl">
                  <CheckCircle2 className="w-4 h-4" /> Attive
                </span>
              ) : (
                <button
                  onClick={handleEnablePush}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                >
                  Attiva Push
                </button>
              )}
            </div>

            {news.map((n) => (
              <div key={n.id} className="bg-white rounded-2xl border border-slate-200 p-4">
                <h3 className="font-bold text-slate-900">{n.title}</h3>
                <p className="text-sm text-slate-600 mt-1">{n.body}</p>
                <p className="text-xs text-slate-400 mt-2">
                  {new Date(n.published_at).toLocaleDateString('it-IT')}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-slate-200 px-2 py-2 flex justify-around z-40">
        {[
          { id: 'card', label: 'Tessera', icon: CreditCard },
          { id: 'coupons', label: 'Buoni', icon: Ticket },
          { id: 'giftcards', label: 'Gift Card', icon: Gift },
          { id: 'news', label: 'News', icon: Bell },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id as ClientTab)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-xs font-medium transition ${
                active ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
