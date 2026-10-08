import React, { useEffect, useState } from 'react';
import { ArrowLeft, Mail, Phone, Search, Users } from 'lucide-react';
import { formatINR } from '../utils/currency';
import { apiUrl } from '../utils/api';

export default function CustomerDirectory({ businessId, onBackToDashboard, language = 'en' }) {
  const [customers, setCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const isTamil = language === 'ta';

  useEffect(() => {
    fetch(apiUrl(`/api/stores/${businessId}/customers`))
      .then(response => response.ok ? response.json() : { customers: [] })
      .then(data => setCustomers(data.customers || []))
      .catch(() => setCustomers([]));
  }, [businessId]);

  const filteredCustomers = customers.filter(customer => `${customer.name} ${customer.email} ${customer.phone}`.toLowerCase().includes(searchTerm.toLowerCase()));
  const totalSpent = customers.reduce((total, customer) => total + Number(customer.totalSpent || 0), 0);

  return (
    <div className="dashboard-canvas space-y-5 animate-page-enter">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-rose-600"><Users className="h-3 w-3" /> Customer directory</div>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">Customers dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">{isTamil ? 'உங்கள் customer relationships மற்றும் orders-ஐ பார்க்கவும்.' : 'See your customers, orders, and completed spending in one place.'}</p>
        </div>
        <button onClick={onBackToDashboard} className="dashboard-action"><ArrowLeft className="h-3.5 w-3.5" /> Dashboard</button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="dashboard-kpi dashboard-kpi-emerald"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Customers</p><p className="dashboard-kpi-value mt-3 text-2xl font-black">{customers.length}</p><p className="mt-1 text-[10px] font-semibold text-slate-500">Registered buyers</p></div>
        <div className="dashboard-kpi dashboard-kpi-sky"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Orders</p><p className="dashboard-kpi-value mt-3 text-2xl font-black">{customers.reduce((total, customer) => total + Number(customer.ordersCount || 0), 0)}</p><p className="mt-1 text-[10px] font-semibold text-slate-500">Customer orders</p></div>
        <div className="dashboard-kpi dashboard-kpi-violet"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Customer spend</p><p className="dashboard-kpi-value mt-3 text-2xl font-black">{formatINR(totalSpent)}</p><p className="mt-1 text-[10px] font-semibold text-slate-500">Completed orders</p></div>
      </div>

      <section className="dashboard-panel overflow-hidden p-0">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><div><h2>Customer list</h2><p>Search your registered customers.</p></div><div className="relative"><Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" /><input value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder="Search customers" className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-rose-300 sm:w-56" /></div></div>
        {filteredCustomers.length === 0 ? <div className="p-12 text-center text-xs text-slate-400">No customers registered yet.</div> : <div className="divide-y divide-slate-100">{filteredCustomers.map((customer, customerIndex) => <div key={customer.email} className="grid gap-3 px-5 py-4 sm:grid-cols-[42px_1.5fr_1fr_110px_130px] sm:items-center"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-50 text-xs font-black text-rose-700">{String(customerIndex + 1).padStart(2, '0')}</span><div><p className="text-xs font-bold text-slate-800">{customer.name}</p><p className="mt-1 flex items-center gap-1 text-[10px] text-slate-400"><Mail className="h-3 w-3" /> {customer.email}</p></div><p className="flex items-center gap-1 text-xs text-slate-500"><Phone className="h-3 w-3" /> {customer.phone || 'No phone'}</p><p className="text-xs font-bold text-slate-700">{customer.ordersCount} orders</p><p className="text-right text-xs font-black text-slate-800">{formatINR(customer.totalSpent || 0)}</p></div>)}</div>}
      </section>
    </div>
  );
}
