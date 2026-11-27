import Link from 'next/link';
import { CreditCard, ShieldCheck, UserPlus, Code2, LogIn } from 'lucide-react';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
      <div className="max-w-2xl w-full bg-white rounded-3xl shadow-lg border border-slate-100 p-8 space-y-6 text-center">
        <h1 className="text-3xl font-extrabold text-slate-900">
          GESTIONE CLIENTI — Piattaforma Fedeltà PWA
        </h1>
        <p className="text-slate-600 text-sm">
          Tessera digitale con QR Code, Buoni Sconto, Gift Card a scalare, Notifiche Web Push e
          Console Admin multi-settore.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-left">
          <Link
            href="/login"
            className="p-4 rounded-2xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 transition flex items-center gap-3"
          >
            <LogIn className="w-5 h-5 text-blue-600 shrink-0" />
            <div>
              <p className="font-bold text-sm text-slate-900">Accedi / Login Demo</p>
              <p className="text-xs text-slate-500">Accesso rapido Admin o Cliente</p>
            </div>
          </Link>

          <Link
            href="/register"
            className="p-4 rounded-2xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition flex items-center gap-3"
          >
            <UserPlus className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <p className="font-bold text-sm text-slate-900">Registrazione Cliente</p>
              <p className="text-xs text-slate-500">Con OAuth Google/Apple e campi dinamici</p>
            </div>
          </Link>

          <Link
            href="/app"
            className="p-4 rounded-2xl border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/40 transition flex items-center gap-3"
          >
            <CreditCard className="w-5 h-5 text-indigo-600 shrink-0" />
            <div>
              <p className="font-bold text-sm text-slate-900">Client App PWA</p>
              <p className="text-xs text-slate-500">Tessera QR, Buoni, Gift Card, News</p>
            </div>
          </Link>

          <Link
            href="/admin"
            className="p-4 rounded-2xl border border-slate-200 hover:border-amber-500 hover:bg-amber-50/40 transition flex items-center gap-3"
          >
            <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <p className="font-bold text-sm text-slate-900">Admin Console</p>
              <p className="text-xs text-slate-500">Gestione punti, buoni, push e regole</p>
            </div>
          </Link>
        </div>

        <div className="pt-2">
          <Link
            href="/demo-embed"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-blue-600"
          >
            <Code2 className="w-4 h-4" />
            Apri simulazione Iframe Embed (/demo-embed)
          </Link>
        </div>
      </div>
    </main>
  );
}
