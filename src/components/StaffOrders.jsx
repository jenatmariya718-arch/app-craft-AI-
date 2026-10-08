import React, { useState } from 'react';
import { ArrowLeft, BarChart3, Bell, Check, Clock3, CreditCard, LogIn, LogOut, PackageCheck, X } from 'lucide-react';
import { formatINR } from '../utils/currency';
import { translate } from '../i18n';
import { apiUrl } from '../utils/api';

const statusStyles = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  processing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  cash_received: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-slate-100 text-slate-700 border-slate-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200'
};

export default function StaffOrders({ orders, onUpdateOrder, onBackToDashboard, businessId, staffUser, ownerName, shopName, newOrderNotification, onDismissNotification, language = 'en' }) {
  const t = key => translate(language, key);
  const attendanceKey = `appcraft-${businessId}-attendance-${staffUser.email}`;
  const [clockedIn, setClockedIn] = useState(false);
  React.useEffect(() => {
    fetch(apiUrl(`/api/stores/${businessId}/attendance/${encodeURIComponent(staffUser.email)}`))
      .then(response => response.json())
      .then(data => setClockedIn(Boolean(data.clockedIn)))
      .catch(() => {});
  }, [attendanceKey, businessId, staffUser.email]);
  const updateStatus = (order, status) => onUpdateOrder(order.id, status);
  const staffEmail = staffUser.email.trim().toLowerCase();
  const toggleAttendance = () => {
    const nextClockedIn = !clockedIn;
    fetch(apiUrl(`/api/stores/${businessId}/attendance/${encodeURIComponent(staffUser.email)}`), {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clockedIn: nextClockedIn })
    }).then(response => response.ok && setClockedIn(nextClockedIn)).catch(() => {});
  };
  const pendingOrders = orders.filter(order => order.status !== 'completed').length;
  const completedByStaff = orders.filter(order => order.status === 'completed' && order.completedBy?.toLowerCase() === staffEmail);
  const completedOrders = completedByStaff.length;
  const completedRevenue = completedByStaff.reduce((total, order) => total + (order.totalAmount || 0), 0);
  const today = new Date().toDateString();
  const completedToday = completedByStaff.filter(order => new Date(order.timestamp).toDateString() === today);
  const todayRevenue = completedToday.reduce((total, order) => total + (order.totalAmount || 0), 0);
  const salesHistogram = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    const value = completedByStaff.filter(order => new Date(order.timestamp).toDateString() === date.toDateString()).reduce((total, order) => total + (order.totalAmount || 0), 0);
    return { label: date.toLocaleDateString([], { weekday: 'short' }), value };
  });
  const maxHistogramValue = Math.max(...salesHistogram.map(item => item.value), 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-indigo-600" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Staff Sales Dashboard</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">Your completed sales, credits, and active orders.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={toggleAttendance} className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-sm ${clockedIn ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-600 text-white hover:bg-emerald-700'}`}>
            {clockedIn ? <LogOut className="h-3.5 w-3.5" /> : <LogIn className="h-3.5 w-3.5" />}
            {clockedIn ? t('clockOut') : t('clockIn')}
          </button>
          <button onClick={onBackToDashboard} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
            <ArrowLeft className="h-3.5 w-3.5" /> {t('dashboard')}
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-[10px] font-bold uppercase text-slate-400">{t('status')}</p><p className={`mt-1 text-sm font-bold ${clockedIn ? 'text-emerald-600' : 'text-slate-500'}`}>{clockedIn ? 'Clocked in' : t('offShift')}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-[10px] font-bold uppercase text-slate-400">{t('openOrders')}</p><p className="mt-1 text-xl font-black text-slate-900">{pendingOrders}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-[10px] font-bold uppercase text-slate-400">{t('completedToday')}</p><p className="mt-1 text-xl font-black text-slate-900">{completedToday.length}</p></div>
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4"><p className="text-[10px] font-bold uppercase text-emerald-600">{t('todaySales')}</p><p className="mt-1 text-sm font-black text-slate-900">{formatINR(todayRevenue)}</p></div>
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4"><p className="text-[10px] font-bold uppercase text-indigo-600">{t('totalSalesLabel')}</p><p className="mt-1 text-sm font-black text-slate-900">{formatINR(completedRevenue)}</p></div>
        <div className="rounded-xl border border-violet-100 bg-violet-50/40 p-4"><p className="text-[10px] font-bold uppercase text-violet-600">Credits</p><p className="mt-1 text-xl font-black text-slate-900">{completedOrders}</p></div>
      </div>

      <section className="rounded-xl border border-rose-100 bg-gradient-to-br from-white to-rose-50/60 p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div><h2 className="text-sm font-black text-slate-900">My sales histogram</h2><p className="mt-1 text-[10px] text-slate-500">Completed sales from the last 7 days</p></div>
          <BarChart3 className="h-5 w-5 text-rose-500" />
        </div>
        <div className="mt-5 flex h-44 items-end justify-between gap-2 border-b border-rose-100 px-1">
          {salesHistogram.map(item => (
            <div key={item.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <span className="text-[9px] font-bold text-slate-500">{item.value ? formatINR(item.value) : '-'}</span>
              <div className="staff-sales-bar w-full max-w-10 rounded-t-lg" style={{ height: `${Math.max(item.value ? 10 : 3, (item.value / maxHistogramValue) * 100)}%` }} />
              <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{item.label}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4"><p className="text-[10px] font-bold uppercase tracking-wide text-indigo-500">Owner</p><p className="mt-1 text-sm font-bold text-slate-800">{ownerName}</p></div>
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4"><p className="text-[10px] font-bold uppercase tracking-wide text-indigo-500">Shop</p><p className="mt-1 text-sm font-bold text-slate-800">{shopName}</p></div>
      </div>

      {newOrderNotification && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800 shadow-sm" role="status">
          <div className="flex items-center gap-2"><Bell className="h-4 w-4" /><p className="text-xs font-bold">New Order #{newOrderNotification.id} received</p></div>
          <button onClick={onDismissNotification} className="rounded-lg p-1 text-emerald-600 hover:bg-emerald-100" title="Dismiss notification"><X className="h-4 w-4" /></button>
        </div>
      )}

      <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 text-xs text-indigo-800">
        Orders from the public QR storefront appear here with the customer's selected payment method: Cash or Online.
      </div>

      <div className="space-y-4">
        {orders.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-400">No customer orders yet.</div>
        ) : orders.map(order => (
          <article key={order.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900">New Order {order.id}</h2>
                  <span className={`rounded-full border px-2 py-1 text-[10px] font-bold ${statusStyles[order.status || 'pending']}`}>{(order.status || 'pending').replace('_', ' ')}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">Customer: {order.customerName} · Payment: {order.paymentMethod || 'Cash'}</p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-lg font-black text-slate-900">{formatINR(order.totalAmount)}</p>
                <p className="text-[10px] text-slate-400">{new Date(order.timestamp).toLocaleString()}</p>
              </div>
            </div>

            <div className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-100">
              {order.items.map(item => (
                <div key={item.id} className="flex items-center justify-between px-3 py-2 text-xs">
                  <span className="font-semibold text-slate-700">{item.quantity} × {item.name}</span>
                  <span className="text-slate-500">{formatINR(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {(order.status === 'pending' || !order.status) && (
                <button onClick={() => updateStatus(order, 'processing')} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-[10px] font-bold text-white hover:bg-indigo-700"><Clock3 className="h-3.5 w-3.5" /> Accept / Process</button>
              )}
              {order.status === 'processing' && (
                <button onClick={() => updateStatus(order, 'cash_received')} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-[10px] font-bold text-white hover:bg-emerald-700"><CreditCard className="h-3.5 w-3.5" /> Cash Received</button>
              )}
              {order.status === 'cash_received' && (
                <button onClick={() => updateStatus(order, 'completed')} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-[10px] font-bold text-white hover:bg-slate-900"><Check className="h-3.5 w-3.5" /> Mark Completed</button>
              )}
              {(order.status === 'pending' || order.status === 'processing') && (
                <button onClick={() => updateStatus(order, 'cancelled')} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[10px] font-bold text-rose-700 hover:bg-rose-100">Cancel Order</button>
              )}
              {order.status === 'completed' && <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-[10px] font-bold text-emerald-700"><Check className="h-3.5 w-3.5" /> Paid and completed</span>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
