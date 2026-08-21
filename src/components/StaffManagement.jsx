import React, { useState } from 'react';
import { ArrowLeft, ClipboardList, ShieldCheck, UserPlus, UserRound, X } from 'lucide-react';
import { formatINR } from '../utils/currency';
import { translate } from '../i18n';

export default function StaffManagement({ onBackToDashboard, onCreateStaff, onRemoveStaff, staff, orders, ownerName, shopName, language = 'en' }) {
  const t = key => translate(language, key);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const addStaff = async (event) => {
    event.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError('Enter the staff name, email, and password.');
      return;
    }
    if (password.length < 6) {
      setError('Staff password must be at least 6 characters.');
      return;
    }
    const account = { id: Date.now(), name: name.trim(), email: email.trim().toLowerCase(), password, role: 'staff', access: 'Orders and stock' };
    const created = await onCreateStaff(account);
    if (!created) {
      setError('This email already has an AppCraft account or the server is unavailable.');
      return;
    }
    setName('');
    setEmail('');
    setPassword('');
    setError('');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-indigo-600" /><h1 className="text-2xl font-bold text-slate-900">{t('manageStaff')}</h1></div>
          <p className="mt-1 text-sm text-slate-500">Give employees access to incoming orders, status updates, stock, and cash confirmation.</p>
        </div>
        <button onClick={onBackToDashboard} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm"><ArrowLeft className="h-3.5 w-3.5" /> {t('dashboard')}</button>
      </div>

      <form onSubmit={addStaff} className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-5 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900">{t('addStaff')}</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <input value={name} onChange={event => setName(event.target.value)} placeholder="Full name" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500" />
          <input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="Email address" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500" />
          <input type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Login password" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500" />
          <button className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700"><UserPlus className="h-3.5 w-3.5" /> {t('add')}</button>
        </div>
        {error && <p className="mt-2 text-xs font-semibold text-rose-600">{error}</p>}
      </form>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Owner</p>
          <p className="mt-1 text-sm font-bold text-slate-800">{ownerName}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Shop</p>
          <p className="mt-1 text-sm font-bold text-slate-800">{shopName}</p>
        </div>
      </div>

      <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {staff.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-400">No staff accounts assigned yet.</div>
        ) : staff.map(member => (
          <div key={member.id} className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-50 text-indigo-600"><UserRound className="h-4 w-4" /></div><div><p className="text-xs font-bold text-slate-800">{member.name}</p><p className="text-[10px] text-slate-400">{member.email} · {member.access}</p><p className="mt-1 text-[10px] font-semibold text-indigo-600">Owner: {ownerName} · Shop: {shopName}</p></div></div>
            <button onClick={() => onRemoveStaff(member.email)} className="text-slate-400 hover:text-rose-600" title="Remove staff"><X className="h-4 w-4" /></button>
          </div>
        ))}
      </div>

      <section className="space-y-3">
        <div className="flex items-center gap-2"><ClipboardList className="h-4 w-4 text-indigo-600" /><h2 className="text-sm font-bold text-slate-900">Recent orders</h2></div>
        {orders.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-400">No orders placed yet.</div>
        ) : (
          <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {orders.slice(0, 5).map(order => (
              <div key={order.id} className="flex items-center justify-between gap-3 p-4">
                <div><p className="text-xs font-bold text-slate-800">Order {order.id}</p><p className="text-[10px] text-slate-400">{order.customerName} · {new Date(order.timestamp).toLocaleString()}</p></div>
                <div className="text-right"><p className="text-xs font-bold text-slate-800">{formatINR(order.totalAmount)}</p><p className="text-[10px] font-semibold capitalize text-indigo-600">{(order.status || 'pending').replace('_', ' ')}</p></div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
