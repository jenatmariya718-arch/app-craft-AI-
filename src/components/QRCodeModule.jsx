import React, { useState } from 'react';
import { ArrowLeft, Check, Copy, Download, ExternalLink, QrCode, Store } from 'lucide-react';

export default function QRCodeModule({ businessId, storeName, onBackToDashboard, language = 'en' }) {
  const [copied, setCopied] = useState(false);
  const publicAppUrl = import.meta.env.VITE_PUBLIC_APP_URL || window.location.origin;
  const storefrontUrl = `${publicAppUrl.replace(/\/$/, '')}/store/${businessId}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=600x600&data=${encodeURIComponent(storefrontUrl)}`;
  const isTamil = language === 'ta';

  const copyLink = async () => {
    await navigator.clipboard?.writeText(storefrontUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 animate-page-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <button type="button" onClick={onBackToDashboard} className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600">
            <ArrowLeft className="h-3.5 w-3.5" /> {isTamil ? 'Dashboard-க்கு திரும்பவும்' : 'Back to dashboard'}
          </button>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-500">{isTamil ? 'வாடிக்கையாளர் அணுகல்' : 'Customer access'}</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-950">{isTamil ? 'QR Code உருவாக்கி' : 'QR Code Generator'}</h1>
          <p className="mt-1 text-sm text-slate-500">{isTamil ? 'உங்கள் கடை link-ஐ scan செய்யக்கூடிய QR code ஆக பகிரவும்.' : 'Share your store link as a scannable QR code.'}</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
          <Store className="h-4 w-4" /> {storeName || (isTamil ? 'உங்கள் கடை' : 'Your store')}
        </div>
      </div>

      <section className="grid gap-5 overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-[minmax(240px,0.8fr)_1.2fr] md:p-8">
        <div className="flex flex-col items-center justify-center rounded-2xl bg-slate-50 p-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <img src={qrUrl} alt={isTamil ? 'கடை QR Code' : 'Store QR Code'} className="h-56 w-56" />
          </div>
          <p className="mt-4 text-center text-[11px] font-semibold text-slate-500">{isTamil ? 'Phone camera மூலம் scan செய்யவும்' : 'Scan with any phone camera'}</p>
        </div>

        <div className="flex flex-col justify-center">
          <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600"><QrCode className="h-6 w-6" /></div>
          <h2 className="text-xl font-black text-slate-900">{isTamil ? 'உங்கள் customer app link' : 'Your customer app link'}</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">{isTamil ? 'இந்த QR code-ஐ கடையில், bill-ல் அல்லது social media-வில் பகிர்ந்து customers-ஐ நேரடியாக ordering app-க்கு அழைக்கலாம்.' : 'Place this QR code in your store, on receipts, or on social media to send customers straight to your ordering app.'}</p>

          <div className="mt-5 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
            <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-600">{storefrontUrl}</span>
            <button type="button" onClick={copyLink} title={isTamil ? 'Link copy செய்யவும்' : 'Copy store link'} className="rounded-lg p-2 text-slate-500 hover:bg-white hover:text-indigo-600">
              {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <a href={qrUrl} download="store-qr-code.png" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700">
              <Download className="h-4 w-4" /> {isTamil ? 'QR Download' : 'Download QR'}
            </a>
            <a href={storefrontUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-indigo-200 hover:text-indigo-600">
              <ExternalLink className="h-4 w-4" /> {isTamil ? 'Store திறக்கவும்' : 'Open storefront'}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
