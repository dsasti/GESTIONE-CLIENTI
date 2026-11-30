'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type {
  BusinessSettings,
  Coupon,
  GiftCard,
  NewsPost,
  PointTransaction,
  Profile,
} from '@/types/database';
import {
  Users,
  Ticket,
  Gift,
  Bell,
  Settings,
  Search,
  Plus,
  Minus,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Menu,
  X,
  Eye,
  Pencil,
  Trash2,
} from 'lucide-react';

type Tab = 'customers' | 'coupons' | 'giftcards' | 'news' | 'settings';

export default function AdminConsole({ adminName }: { adminName: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('customers');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [customers, setCustomers] = useState<Profile[]>([]);
  const [transactions, setTransactions] = useState<PointTransaction[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [giftCards, setGiftCards] = useState<GiftCard[]>([]);
  const [newsPosts, setNewsPosts] = useState<NewsPost[]>([]);
  const [pushCount, setPushCount] = useState(0);

  // Search & selected customer
  const [query, setQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Profile | null>(null);
  const [spendAmount, setSpendAmount] = useState('');
  const [manualPoints, setManualPoints] = useState('');

  // New coupon form
  const [cTitle, setCTitle] = useState('');
  const [cCode, setCCode] = useState('');
  const [cType, setCType] = useState<'percentage' | 'fixed'>('percentage');
  const [cValue, setCValue] = useState('10');
  const [cMinSpend, setCMinSpend] = useState('0');
  const [cValidUntil, setCValidUntil] = useState('');
  const [cAssignedUser, setCAssignedUser] = useState('');

  // New gift card form
  const [gcQuery, setGcQuery] = useState('');
  const [editingGcId, setEditingGcId] = useState<string | null>(null);
  const [gcEditForm, setGcEditForm] = useState({
    code: '',
    recipient_name: '',
    recipient_email: '',
    remaining_balance: '',
    initial_balance: '',
  });
  const [gcCode, setGcCode] = useState('');
  const [gcName, setGcName] = useState('');
  const [gcEmail, setGcEmail] = useState('');
  const [gcBalance, setGcBalance] = useState('50');
  const [deductMap, setDeductMap] = useState<Record<string, string>>({});

  // Edit customer inline
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [editForm, setEditForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    city: '',
  });

  // News form
  const [nTitle, setNTitle] = useState('');
  const [nBody, setNBody] = useState('');
  const [nPush, setNPush] = useState(true);

  const showToast = (type: 'ok' | 'err', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3500);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview');
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      setSettings(data.settings);
      setCustomers(data.customers || []);
      setTransactions(data.transactions || []);
      setCoupons(data.coupons || []);
      setGiftCards(data.gift_cards || []);
      setNewsPosts(data.news_posts || []);
      setPushCount(data.push_count || 0);
      if (data.customers?.length && !selectedCustomer) {
        setSelectedCustomer(data.customers[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/demo', { method: 'DELETE' });
    router.push('/login');
  };

  const filteredCustomers = customers.filter((c) => {
    const q = query.toLowerCase();
    return (
      c.first_name.toLowerCase().includes(q) ||
      c.last_name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.card_code.toLowerCase().includes(q)
    );
  });

  const handlePoints = async (action: 'earn' | 'redeem') => {
    if (!selectedCustomer) return;
    const res = await fetch('/api/admin/points', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: selectedCustomer.id,
        action,
        purchase_amount: spendAmount ? Number(spendAmount) : undefined,
        manual_points: manualPoints ? Number(manualPoints) : undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast('err', data.error || 'Errore operazione punti');
      return;
    }
    setCustomers((prev) =>
      prev.map((c) => (c.id === data.customer.id ? data.customer : c))
    );
    setSelectedCustomer(data.customer);
    setTransactions((prev) => [data.transaction, ...prev]);
    setSpendAmount('');
    setManualPoints('');
    showToast('ok', `Saldo aggiornato: ${data.customer.points_balance} punti`);
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: cTitle,
        code: cCode,
        discount_type: cType,
        discount_value: Number(cValue),
        min_spend: Number(cMinSpend),
        valid_until: cValidUntil || null,
        assigned_user_id: cAssignedUser || null,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setCoupons((prev) => [data.coupon, ...prev]);
      setCTitle('');
      setCCode('');
      setCValidUntil('');
      setCAssignedUser('');
      showToast('ok', 'Buono sconto creato');
    }
  };

  const handleToggleCoupon = async (coupon_id: string) => {
    const res = await fetch('/api/admin/coupons', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle', coupon_id }),
    });
    const data = await res.json();
    if (res.ok) {
      setCoupons((prev) => prev.map((c) => (c.id === coupon_id ? data.coupon : c)));
    }
  };

  const handleCreateGiftCard = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/gift-cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: gcCode || undefined,
        recipient_name: gcName,
        recipient_email: gcEmail,
        initial_balance: Number(gcBalance),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setGiftCards((prev) => [data.gift_card, ...prev]);
      setGcCode('');
      setGcName('');
      setGcEmail('');
      showToast('ok', `Gift Card ${data.gift_card.code} emessa`);
    }
  };

  const handleDeleteGiftCard = async (id: string) => {
    if (!confirm('Eliminare definitivamente questa Gift Card?')) return;
    const res = await fetch(`/api/admin/gift-cards?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setGiftCards((prev) => prev.filter((g) => g.id !== id));
      showToast('ok', 'Gift Card eliminata');
    }
  };

  const handleUpdateGiftCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGcId) return;
    const res = await fetch('/api/admin/gift-cards', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: editingGcId,
        code: gcEditForm.code,
        recipient_name: gcEditForm.recipient_name,
        recipient_email: gcEditForm.recipient_email,
        remaining_balance: Number(gcEditForm.remaining_balance),
        initial_balance: Number(gcEditForm.initial_balance),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setGiftCards((prev) =>
        prev.map((g) => (g.id === editingGcId ? data.gift_card : g))
      );
      setEditingGcId(null);
      showToast('ok', 'Gift Card aggiornata');
    } else {
      showToast('err', data.error || 'Errore aggiornamento');
    }
  };

  const handleUpdateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    const res = await fetch('/api/admin/customers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: selectedCustomer.id, ...editForm }),
    });
    const data = await res.json();
    if (res.ok) {
      setCustomers((prev) =>
        prev.map((c) => (c.id === selectedCustomer.id ? data.customer : c))
      );
      setSelectedCustomer(data.customer);
      setEditingCustomer(false);
      showToast('ok', 'Dati cliente aggiornati');
    } else {
      showToast('err', data.error || 'Errore aggiornamento');
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    if (!confirm('Eliminare definitivamente questo cliente?')) return;
    const res = await fetch(`/api/admin/customers?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      const remaining = customers.filter((c) => c.id !== id);
      setCustomers(remaining);
      setSelectedCustomer(remaining[0] || null);
      showToast('ok', 'Cliente eliminato');
    }
  };

  const handleDeductGiftCard = async (gift_card_id: string) => {
    const amount = Number(deductMap[gift_card_id] || 0);
    const res = await fetch('/api/admin/gift-cards', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gift_card_id, deduct_amount: amount }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast('err', data.error || 'Errore');
      return;
    }
    setGiftCards((prev) =>
      prev.map((g) => (g.id === gift_card_id ? data.gift_card : g))
    );
    setDeductMap((prev) => ({ ...prev, [gift_card_id]: '' }));
    showToast('ok', `Credito scalato. Residuo: ${data.gift_card.remaining_balance}€`);
  };

  const handlePublishNews = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/news', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: nTitle, body: nBody, send_push: nPush }),
    });
    const data = await res.json();
    if (res.ok) {
      setNewsPosts((prev) => [data.post, ...prev]);
      setNTitle('');
      setNBody('');
      showToast('ok', 'News pubblicata');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      showToast('ok', 'Impostazioni salvate');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
        Caricamento Admin Console...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Sidebar Desktop / Topbar Mobile */}
      <aside className="bg-slate-900 text-white md:w-64 shrink-0 flex flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between md:block mb-2 md:mb-6">
            <div>
              <h1 className="font-bold text-lg">{settings?.business_name || 'Admin Console'}</h1>
              <p className="text-xs text-slate-400">Operatore: {adminName}</p>
            </div>
            <div className="flex items-center gap-2 md:hidden">
              <button
                onClick={handleLogout}
                className="p-2 rounded-lg bg-slate-800 text-slate-300"
                title="Esci"
              >
                <LogOut className="w-4 h-4" />
              </button>
              <button
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="p-2 rounded-lg bg-slate-800 text-white"
                aria-label="Apri menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <nav className={`${mobileMenuOpen ? 'flex' : 'hidden'} md:flex flex-col gap-1.5 pt-2 md:pt-0`}>
            {[
              { id: 'customers', label: 'Clienti & Punti', icon: Users },
              { id: 'coupons', label: 'Buoni Sconto', icon: Ticket },
              { id: 'giftcards', label: 'Gift Card', icon: Gift },
              { id: 'news', label: 'News & Push', icon: Bell },
              { id: 'settings', label: 'Impostazioni', icon: Settings },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setTab(item.id as Tab);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                    active ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <button
          onClick={handleLogout}
          className="hidden md:flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm text-slate-300 hover:bg-slate-800 transition mt-6"
        >
          <LogOut className="w-4 h-4" />
          <span>Esci</span>
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 max-w-6xl w-full mx-auto space-y-6">
        {toast && (
          <div
            className={`fixed bottom-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium ${
              toast.type === 'ok'
                ? 'bg-emerald-600 text-white'
                : 'bg-red-600 text-white'
            }`}
          >
            {toast.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* TAB 1: CLIENTI & PUNTI */}
        {tab === 'customers' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cerca nome, email, tel o CARD-..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div className="space-y-2 max-h-[420px] overflow-y-auto">
                {filteredCustomers.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCustomer(c)}
                    className={`w-full text-left p-3 rounded-xl border transition ${
                      selectedCustomer?.id === c.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-slate-100 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-sm text-slate-900">
                        {c.first_name} {c.last_name}
                      </span>
                      <span className="text-xs font-bold text-blue-600">
                        {c.points_balance} pt
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {c.card_code} • {c.email}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2 space-y-6">
              {selectedCustomer ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                  <div className="flex flex-wrap justify-between items-start gap-4">
                    <div>
                      <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                        {selectedCustomer.card_code}
                      </span>
                      <h2 className="text-xl font-bold text-slate-900 mt-2">
                        {selectedCustomer.first_name} {selectedCustomer.last_name}
                      </h2>
                      <p className="text-sm text-slate-500">
                        {selectedCustomer.email} {selectedCustomer.phone ? `• ${selectedCustomer.phone}` : ''}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <a
                          href={`/app?previewUserId=${selectedCustomer.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Vedi come cliente
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setEditForm({
                              first_name: selectedCustomer.first_name,
                              last_name: selectedCustomer.last_name,
                              email: selectedCustomer.email,
                              phone: selectedCustomer.phone || '',
                              city: selectedCustomer.city || '',
                            });
                            setEditingCustomer((v) => !v);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Modifica
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomer(selectedCustomer.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Elimina
                        </button>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500 uppercase">Saldo Attuale</p>
                      <p className="text-3xl font-extrabold text-blue-600">
                        {selectedCustomer.points_balance} pt
                      </p>
                    </div>
                  </div>

                  {editingCustomer && (
                    <form
                      onSubmit={handleUpdateCustomer}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                    >
                      <p className="text-xs font-bold text-slate-700 uppercase">Modifica Dati Cliente</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          required
                          placeholder="Nome"
                          value={editForm.first_name}
                          onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Cognome"
                          value={editForm.last_name}
                          onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm"
                        />
                        <input
                          type="email"
                          required
                          placeholder="Email"
                          value={editForm.email}
                          onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Telefono"
                          value={editForm.phone}
                          onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Città"
                          value={editForm.city}
                          onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                        >
                          Salva Modifiche
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCustomer(false)}
                          className="px-4 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold"
                        >
                          Annulla
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Importo Spesa (€) — calcolo automatico
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={spendAmount}
                        onChange={(e) => setSpendAmount(e.target.value)}
                        placeholder="Es. 25.00"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Oppure Punti Manuali (aggiungi / scala)
                      </label>
                      <input
                        type="number"
                        value={manualPoints}
                        onChange={(e) => setManualPoints(e.target.value)}
                        placeholder="Es. 50"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => handlePoints('earn')}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
                    >
                      <Plus className="w-4 h-4" />
                      Accredita Punti
                    </button>
                    <button
                      onClick={() => handlePoints('redeem')}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
                    >
                      <Minus className="w-4 h-4" />
                      Scala Punti (Premio)
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <h3 className="font-bold text-slate-900 mb-3">Ultimi Movimenti Punti</h3>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex justify-between items-center py-2 border-b border-slate-100 last:border-0 text-sm"
                    >
                      <div>
                        <p className="font-medium text-slate-800">{tx.description}</p>
                        <p className="text-xs text-slate-400">
                          {new Date(tx.created_at).toLocaleString('it-IT')}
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
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: BUONI SCONTO */}
        {tab === 'coupons' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleCreateCoupon}
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3.5 h-fit"
            >
              <h2 className="font-bold text-lg text-slate-900">Nuovo Buono Sconto</h2>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Titolo *</label>
                <input
                  type="text"
                  required
                  placeholder="Es. Sconto 15%"
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Codice (opzionale)</label>
                <input
                  type="text"
                  placeholder="Es. ESTATE15"
                  value={cCode}
                  onChange={(e) => setCCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm uppercase"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Tipo Sconto</label>
                  <select
                    value={cType}
                    onChange={(e) => setCType(e.target.value as 'percentage' | 'fixed')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  >
                    <option value="percentage">Percentuale (%)</option>
                    <option value="fixed">Fisso (€)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Valore *</label>
                  <input
                    type="number"
                    required
                    value={cValue}
                    onChange={(e) => setCValue(e.target.value)}
                    placeholder="10"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Spesa minima (€)</label>
                <input
                  type="number"
                  value={cMinSpend}
                  onChange={(e) => setCMinSpend(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Data di scadenza (opzionale)</label>
                <input
                  type="date"
                  value={cValidUntil}
                  onChange={(e) => setCValidUntil(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Assegna a</label>
                <select
                  value={cAssignedUser}
                  onChange={(e) => setCAssignedUser(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                >
                  <option value="">Tutti i clienti</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.first_name} {c.last_name} ({c.card_code})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm"
              >
                Crea Buono
              </button>
            </form>

            <div className="lg:col-span-2 space-y-3">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap justify-between items-center gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100">
                        {c.code}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          c.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {c.is_active ? 'Attivo' : 'Disattivo'}
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-900 mt-1">{c.title}</h3>
                    <p className="text-xs text-slate-500">
                      Sconto: {c.discount_value}
                      {c.discount_type === 'percentage' ? '%' : '€'} • Spesa min: {c.min_spend}€
                    </p>
                  </div>
                  <button
                    onClick={() => handleToggleCoupon(c.id)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium hover:bg-slate-50"
                  >
                    {c.is_active ? 'Disattiva' : 'Attiva'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: GIFT CARD */}
        {tab === 'giftcards' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleCreateGiftCard}
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit"
            >
              <h2 className="font-bold text-lg text-slate-900">Emetti Gift Card</h2>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Numero / Codice Gift (vuoto = progressivo automatico)
                </label>
                <input
                  type="text"
                  placeholder="Es. GIFT-0001"
                  value={gcCode}
                  onChange={(e) => setGcCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm uppercase"
                />
              </div>
              <input
                type="text"
                required
                placeholder="Nome destinatario"
                value={gcName}
                onChange={(e) => setGcName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="email"
                placeholder="Email destinatario (opzionale)"
                value={gcEmail}
                onChange={(e) => setGcEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="number"
                required
                step="0.01"
                placeholder="Importo iniziale (€)"
                value={gcBalance}
                onChange={(e) => setGcBalance(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm"
              >
                Emetti Gift Card
              </button>
            </form>

            <div className="lg:col-span-2 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={gcQuery}
                  onChange={(e) => setGcQuery(e.target.value)}
                  placeholder="Scansiona QR / cerca codice GIFT-, nome o email..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                />
              </div>
              {giftCards
                .filter((gc) => {
                  const q = gcQuery.toLowerCase();
                  return (
                    gc.code.toLowerCase().includes(q) ||
                    gc.recipient_name.toLowerCase().includes(q) ||
                    gc.recipient_email.toLowerCase().includes(q)
                  );
                })
                .map((gc) => (
                <div
                  key={gc.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
                >
                  <div className="flex flex-wrap justify-between items-center gap-4">
                  <div>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                      {gc.code}
                    </span>
                    <h3 className="font-bold text-slate-900 mt-1">{gc.recipient_name}</h3>
                    <p className="text-xs text-slate-500">
                      Residuo:{' '}
                      <strong className="text-slate-900">{gc.remaining_balance.toFixed(2)}€</strong>{' '}
                      / {gc.initial_balance.toFixed(2)}€
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.01"
                      placeholder="€ da scalare"
                      value={deductMap[gc.id] || ''}
                      onChange={(e) =>
                        setDeductMap((prev) => ({ ...prev, [gc.id]: e.target.value }))
                      }
                      className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                    />
                    <button
                      onClick={() => handleDeductGiftCard(gc.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium"
                    >
                      Scala credito
                    </button>
                    <button
                      onClick={() => {
                        setEditingGcId(editingGcId === gc.id ? null : gc.id);
                        setGcEditForm({
                          code: gc.code,
                          recipient_name: gc.recipient_name,
                          recipient_email: gc.recipient_email,
                          remaining_balance: String(gc.remaining_balance),
                          initial_balance: String(gc.initial_balance),
                        });
                      }}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                      title="Modifica Gift Card"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteGiftCard(gc.id)}
                      className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700"
                      title="Elimina Gift Card"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  </div>
                  {editingGcId === gc.id && (
                    <form
                      onSubmit={handleUpdateGiftCard}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                    >
                      <input
                        type="text"
                        required
                        placeholder="Codice"
                        value={gcEditForm.code}
                        onChange={(e) => setGcEditForm({ ...gcEditForm, code: e.target.value })}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs uppercase"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Nome destinatario"
                        value={gcEditForm.recipient_name}
                        onChange={(e) => setGcEditForm({ ...gcEditForm, recipient_name: e.target.value })}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                      />
                      <input
                        type="email"
                        placeholder="Email destinatario"
                        value={gcEditForm.recipient_email}
                        onChange={(e) => setGcEditForm({ ...gcEditForm, recipient_email: e.target.value })}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                      />
                      <input
                        type="number"
                        step="0.01"
                        required
                        placeholder="Credito residuo (€)"
                        value={gcEditForm.remaining_balance}
                        onChange={(e) => setGcEditForm({ ...gcEditForm, remaining_balance: e.target.value })}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                      />
                      <div className="sm:col-span-2 flex gap-2">
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                        >
                          Salva Gift Card
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingGcId(null)}
                          className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold"
                        >
                          Annulla
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: NEWS & PUSH */}
        {tab === 'news' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={handlePublishNews}
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit"
            >
              <h2 className="font-bold text-lg text-slate-900">Pubblica News / Promo</h2>
              <p className="text-xs text-slate-500">
                Dispositivi iscritti alle push: <strong>{pushCount}</strong>
              </p>
              <input
                type="text"
                required
                placeholder="Titolo annuncio"
                value={nTitle}
                onChange={(e) => setNTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <textarea
                required
                rows={4}
                placeholder="Testo della promozione..."
                value={nBody}
                onChange={(e) => setNBody(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={nPush}
                  onChange={(e) => setNPush(e.target.checked)}
                />
                <span>Invia anche notifica push a tutti gli iscritti</span>
              </label>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm"
              >
                Pubblica
              </button>
            </form>

            <div className="lg:col-span-2 space-y-3">
              {newsPosts.map((n) => (
                <div key={n.id} className="bg-white rounded-2xl border border-slate-200 p-4">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold text-slate-900">{n.title}</h3>
                    {n.push_sent && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium">
                        Push inviata
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{n.body}</p>
                  <p className="text-xs text-slate-400 mt-2">
                    {new Date(n.published_at).toLocaleString('it-IT')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: IMPOSTAZIONI ATTIVITÀ */}
        {tab === 'settings' && settings && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 max-w-3xl"
          >
            <h2 className="font-bold text-lg text-slate-900">Configurazione Attività</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nome Attività
                </label>
                <input
                  type="text"
                  value={settings.business_name}
                  onChange={(e) =>
                    setSettings({ ...settings, business_name: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Colore Primario
                </label>
                <input
                  type="color"
                  value={settings.primary_color}
                  onChange={(e) =>
                    setSettings({ ...settings, primary_color: e.target.value })
                  }
                  className="w-full h-10 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Logo URL o Carica Immagine
                </label>
                <div className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={settings.logo_url}
                    onChange={(e) =>
                      setSettings({ ...settings, logo_url: e.target.value })
                    }
                    placeholder="https://... oppure carica file"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                  <label className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer hover:bg-slate-800 whitespace-nowrap">
                    Carica Logo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setSettings({ ...settings, logo_url: reader.result });
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Grandezza Logo Sfondo ({settings.bg_logo_size ?? 260} px)
                </label>
                <input
                  type="range"
                  min="100"
                  max="500"
                  step="10"
                  value={settings.bg_logo_size ?? 260}
                  onChange={(e) =>
                    setSettings({ ...settings, bg_logo_size: Number(e.target.value) })
                  }
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Trasparenza Logo Sfondo ({settings.bg_logo_opacity ?? 10}%)
                </label>
                <input
                  type="range"
                  min="0"
                  max="50"
                  step="2"
                  value={settings.bg_logo_opacity ?? 10}
                  onChange={(e) =>
                    setSettings({ ...settings, bg_logo_opacity: Number(e.target.value) })
                  }
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Modalità Raccolta Punti
                </label>
                <select
                  value={settings.points_mode}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      points_mode: e.target.value as 'per_euro' | 'per_visit',
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                >
                  <option value="per_euro">Per Euro spesi</option>
                  <option value="per_visit">Per Visita (punti fissi)</option>
                </select>
              </div>
              {settings.points_mode === 'per_euro' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Euro necessari per 1 punto
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={settings.euros_per_point}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        euros_per_point: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Punti fissi per visita
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={settings.points_per_visit}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        points_per_visit: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Bonus Benvenuto (punti)
                </label>
                <input
                  type="number"
                  value={settings.welcome_bonus_points}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      welcome_bonus_points: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Testo informativa GDPR / Privacy (mostrato su /register)
              </label>
              <textarea
                rows={3}
                value={settings.privacy_policy_text}
                onChange={(e) =>
                  setSettings({ ...settings, privacy_policy_text: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-700 uppercase">
                Campi Form Registrazione
              </p>
              {(['phone', 'birth_date', 'city'] as const).map((field) => (
                <div key={field} className="flex items-center gap-6 text-sm">
                  <span className="w-32 capitalize font-medium">{field}</span>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={settings.registration_fields[field].enabled}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          registration_fields: {
                            ...settings.registration_fields,
                            [field]: {
                              ...settings.registration_fields[field],
                              enabled: e.target.checked,
                            },
                          },
                        })
                      }
                    />
                    Attivo
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={settings.registration_fields[field].required}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          registration_fields: {
                            ...settings.registration_fields,
                            [field]: {
                              ...settings.registration_fields[field],
                              required: e.target.checked,
                            },
                          },
                        })
                      }
                    />
                    Obbligatorio
                  </label>
                </div>
              ))}
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm"
            >
              Salva Impostazioni
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
