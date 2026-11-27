'use client';

import React, { useEffect, useState } from 'react';

export default function DemoEmbedPage() {
  const [iframeHeight, setIframeHeight] = useState(560);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'GC_EMBED_RESIZE' && typeof event.data.height === 'number') {
        setIframeHeight(event.data.height);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900">
      <header className="bg-white border-b border-stone-200 py-4 px-6">
        <div className="max-w-5xl mx-auto flex justify-between items-center">
          <span className="font-serif text-xl font-bold">Sito Esterno Demo (es. Ristorante)</span>
          <span className="text-xs px-2.5 py-1 rounded-full bg-stone-200 text-stone-700">
            Simulazione Iframe Embed
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto py-10 px-6 grid grid-cols-1 md:grid-cols-2 gap-10 items-start">
        <div className="space-y-4">
          <h1 className="text-3xl font-bold leading-tight">
            Unisciti al nostro Club Fedeltà direttamente dal nostro sito!
          </h1>
          <p className="text-stone-600 text-sm leading-relaxed">
            Questa pagina simula un sito web esterno (es. WordPress, Shopify o sito vetrina) che
            incorpora il modulo di registrazione tramite <code className="bg-stone-200 px-1.5 py-0.5 rounded">&lt;iframe&gt;</code> con
            auto-ridimensionamento automatico via <code className="bg-stone-200 px-1.5 py-0.5 rounded">postMessage</code>.
          </p>
        </div>

        <div>
          <iframe
            src="/embed/register"
            style={{ width: '100%', height: `${iframeHeight}px`, border: 'none' }}
            title="Registrazione Fedeltà"
          />
        </div>
      </main>
    </div>
  );
}
