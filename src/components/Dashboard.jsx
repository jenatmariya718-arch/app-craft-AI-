import React from 'react';
import { formatINR } from '../utils/currency';
import { translate } from '../i18n';
import { ArrowUpRight, BarChart3, CheckCircle2, Eye, Layout, Plus, ShoppingBag, Sparkles, UploadCloud, Users, WalletCards } from 'lucide-react';

const formatCompact = value => {
  if (!value) return '0';
  if (value >= 100000) return `${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
  return String(value);
};

const getBarHeight = (value, max) => `${Math.max(value ? 8 : 3, (value / Math.max(max, 1)) * 100)}%`;

export default function Dashboard({
  stats,
  orders,
  staff = [],
  onTriggerUpload,
  onOpenStorefront,
  onOpenSalesInsights,
  onOpenOrders,
  onOpenProducts,
  onOpenCustomers,
  onTriggerWebsite,
  hasGeneratedWebsite,
  onOpenWebsitePreview,
  generatedWebsiteName,
  language = 'en'
}) {
  const t = key => translate(language, key);
  const completedOrders = orders.filter(order => order.status === 'completed');
  const pendingOrders = orders.filter(order => order.status !== 'completed' && order.status !== 'cancelled');
  const staffSales = staff.map(member => {
    const memberOrders = completedOrders.filter(order => order.completedBy?.trim().toLowerCase() === member.email?.trim().toLowerCase());
    return {
      ...member,
      completedOrders: memberOrders.length,
      revenue: memberOrders.reduce((total, order) => total + (Number(order.totalAmount) || 0), 0),
      unitsSold: memberOrders.reduce((total, order) => total + (Array.isArray(order.items)
        ? order.items.reduce((quantity, item) => quantity + (Number(item.quantity) || 0), 0)
        : 0), 0)
    };
  }).sort((first, second) => second.revenue - first.revenue || second.completedOrders - first.completedOrders).slice(0, 5);
  const topStaffRevenue = staffSales[0]?.revenue || 1;
  const paymentTotal = Math.max((stats.cashOrders || 0) + (stats.onlineOrders || 0), 1);
  const cashShare = ((stats.cashOrders || 0) / paymentTotal) * 100;
  const revenueBars = [
    { label: 'Today', value: stats.todaySales || 0, color: 'bg-fuchsia-500' },
    { label: 'Week', value: stats.weeklySales || 0, color: 'bg-sky-500' },
    { label: 'Month', value: stats.monthlySales || 0, color: 'bg-emerald-500' }
  ];
  const maxRevenue = Math.max(...revenueBars.map(item => item.value), 1);
  const statusBars = [
    { label: 'Completed', value: completedOrders.length, color: 'bg-violet-500' },
    { label: 'Pending', value: pendingOrders.length, color: 'bg-sky-500' },
    { label: 'Cancelled', value: stats.cancelledOrders || 0, color: 'bg-rose-400' }
  ];
  const maxStatus = Math.max(...statusBars.map(item => item.value), 1);
  const cardActions = {
    'Total sales': onOpenSalesInsights,
    Orders: onOpenOrders,
    Customers: onOpenCustomers,
    Products: onOpenProducts,
    Pending: onOpenOrders
  };

  return (
    <div className="dashboard-canvas space-y-5 animate-page-enter">
      <div className="dashboard-heading flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-violet-500"><Sparkles className="h-3 w-3" /> Merchant intelligence</div><h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">{t('merchantDashboard')}</h1><p className="mt-1 text-sm text-slate-500">A concise overview of your store for faster decisions.</p></div>
        <div className="flex flex-wrap gap-2"><button onClick={onOpenStorefront} className="dashboard-action dashboard-action-primary"><ShoppingBag className="h-3.5 w-3.5" /> Open store</button><button onClick={onTriggerUpload} className="dashboard-action"><UploadCloud className="h-3.5 w-3.5" /> Scan catalog</button></div>
      </div>

      <div className="dashboard-kpi-grid grid gap-3 sm:grid-cols-2 xl:grid-cols-5 stagger-children">
        {[
          ['Total sales', formatINR(stats.revenue || 0), 'Completed orders', 'violet', BarChart3],
          ['Orders', formatCompact(stats.ordersCount), 'All channels', 'sky', ShoppingBag],
          ['Customers', formatCompact(stats.customersCount), 'Unique buyers', 'emerald', Users],
          ['Products', formatCompact(stats.productsCount), 'In your catalog', 'amber', WalletCards],
          ['Pending', formatCompact(pendingOrders.length), 'Needs attention', 'rose', CheckCircle2]
        ].map(([label, value, note, tone, Icon]) => <div key={label} role="button" tabIndex={0} onClick={cardActions[label]} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') cardActions[label]?.(); }} className={`dashboard-kpi dashboard-kpi-${tone} motion-card`}><div className="flex items-start justify-between"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</span><span className={`dashboard-kpi-icon dashboard-${tone}`}><Icon className="h-4 w-4" /></span></div><p className="dashboard-kpi-value mt-4 text-xl font-black text-slate-950">{value}</p><p className="mt-1 text-[10px] font-semibold text-slate-500/80">{note}</p><span className="dashboard-kpi-sheen" aria-hidden="true" /></div>)}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr_0.8fr]">
        <section className="dashboard-panel"><div className="dashboard-panel-heading"><div><h2>Sales performance</h2><p>Revenue across your active periods</p></div><BarChart3 className="h-4 w-4 text-violet-500" /></div><div className="dashboard-chart mt-5"><div className="dashboard-grid-lines"><span /><span /><span /><span /></div><div className="relative z-10 flex h-full items-end justify-around gap-4 px-5 pb-7">{revenueBars.map(item => <div key={item.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><span className="text-[10px] font-bold text-slate-500">{formatINR(item.value)}</span><div className={`dashboard-bar w-full max-w-14 rounded-t-md ${item.color}`} style={{ height: getBarHeight(item.value, maxRevenue) }} /><span className="absolute bottom-0 text-[10px] font-bold uppercase tracking-wide text-slate-400">{item.label}</span></div>)}</div></div></section>
        <section className="dashboard-panel"><div className="dashboard-panel-heading"><div><h2>Payment mix</h2><p>How customers pay</p></div><WalletCards className="h-4 w-4 text-sky-500" /></div><div className="mt-5 flex items-center gap-6"><div className="dashboard-donut" style={{ background: `conic-gradient(#06b6d4 0 ${cashShare}%, #7c3aed ${cashShare}% 100%)` }}><div><strong>{(stats.cashOrders || 0) + (stats.onlineOrders || 0)}</strong><span>orders</span></div></div><div className="space-y-3 text-xs"><p><span className="dashboard-dot bg-cyan-500" />Cash <strong>{stats.cashOrders || 0}</strong></p><p><span className="dashboard-dot bg-violet-600" />Online <strong>{stats.onlineOrders || 0}</strong></p><p className="pt-1 text-[10px] text-slate-400">{cashShare.toFixed(0)}% cash orders</p></div></div></section>
        <section className="dashboard-panel"><div className="dashboard-panel-heading"><div><h2>Order health</h2><p>Current order status</p></div><CheckCircle2 className="h-4 w-4 text-emerald-500" /></div><div className="mt-5 space-y-4">{statusBars.map(item => <div key={item.label}><div className="mb-1 flex justify-between text-[10px] font-bold text-slate-500"><span>{item.label}</span><span>{item.value}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${item.color}`} style={{ width: getBarHeight(item.value, maxStatus) }} /></div></div>)}</div></section>
      </div>

      <section className="dashboard-panel">
        <div className="dashboard-panel-heading">
          <div><h2>Top staff sales</h2><p>Ranked by revenue from completed orders</p></div>
          <Users className="h-4 w-4 text-indigo-500" />
        </div>
        {staffSales.length === 0 ? (
          <p className="mt-5 rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500">
            {staff.length ? 'No completed staff sales yet. Completed orders will appear here.' : 'Add staff members to track sales performance by person.'}
          </p>
        ) : (
          <div className="mt-5 space-y-4">
            {staffSales.map((member, index) => (
              <div key={member.email} className="grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3">
                <span className={`flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-black ${index === 0 ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>{String(index + 1).padStart(2, '0')}</span>
                <div className="min-w-0">
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <span className="truncate text-xs font-bold text-slate-800">{member.name || member.email}</span>
                    <span className="shrink-0 text-[10px] font-semibold text-slate-500">{member.completedOrders} orders · {member.unitsSold} units</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${Math.max(8, (member.revenue / topStaffRevenue) * 100)}%` }} />
                  </div>
                </div>
                <span className="text-right text-[10px] font-bold text-slate-600">{formatINR(member.revenue)}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.45fr_0.55fr]">
        <section className="dashboard-panel overflow-hidden p-0"><div className="dashboard-panel-heading border-b border-slate-100 px-5 py-4"><div><h2>Recent orders</h2><p>Live activity from your sales channels</p></div><span className="dashboard-live"><span /> Live</span></div><div className="overflow-x-auto"><table className="dashboard-table w-full min-w-[620px]"><thead><tr><th>Customer</th><th>Order</th><th>Payment</th><th>Status</th><th className="text-right">Amount</th></tr></thead><tbody>{orders.length === 0 ? <tr><td colSpan="5" className="py-12 text-center text-xs text-slate-400">No orders yet. Launch your Customer Ordering App to start receiving orders.</td></tr> : orders.slice(0, 6).map(order => <tr key={order.id}><td><div className="flex items-center gap-2.5"><span className="dashboard-avatar">{(order.customerName || 'C').charAt(0).toUpperCase()}</span><span className="font-bold text-slate-700">{order.customerName || 'Customer'}</span></div></td><td className="font-mono text-[10px] text-slate-400">#{order.id.slice(-6)}</td><td className="capitalize text-slate-500">{order.paymentMethod || 'cash'}</td><td><span className={`dashboard-status ${order.status === 'completed' ? 'dashboard-status-success' : 'dashboard-status-pending'}`}>{order.status || 'pending'}</span></td><td className="text-right font-black text-slate-700">{formatINR(order.totalAmount || 0)}</td></tr>)}</tbody></table></div></section>
        <section className="dashboard-panel flex flex-col justify-between"><div><div className="dashboard-panel-heading"><div><h2>Sales channels</h2><p>Manage your storefronts</p></div><Layout className="h-4 w-4 text-violet-500" /></div><div className="mt-5 space-y-2.5"><button onClick={onOpenStorefront} className="dashboard-channel"><span className="dashboard-channel-icon bg-emerald-500">APP</span><span><strong>Customer App</strong><small>Live ordering active</small></span><ArrowUpRight className="ml-auto h-3.5 w-3.5" /></button>{hasGeneratedWebsite ? <button onClick={onOpenWebsitePreview} className="dashboard-channel"><span className="dashboard-channel-icon bg-violet-600">WEB</span><span><strong>{generatedWebsiteName || 'Public website'}</strong><small>Theme customizer active</small></span><Eye className="ml-auto h-3.5 w-3.5" /></button> : <button onClick={() => onTriggerWebsite('grocery')} className="dashboard-channel"><span className="dashboard-channel-icon bg-slate-300">WEB</span><span><strong>Create website</strong><small>Build your public storefront</small></span><Plus className="ml-auto h-3.5 w-3.5" /></button>}</div></div><div className="mt-5 rounded-xl bg-violet-50 p-3"><p className="text-[10px] font-bold text-violet-800">Next best action</p><p className="mt-1 text-[10px] leading-relaxed text-violet-600">{pendingOrders.length ? `Review ${pendingOrders.length} pending order${pendingOrders.length > 1 ? 's' : ''} and confirm cash collection.` : 'Scan a catalog photo to keep your customer app stocked.'}</p></div></section>
      </div>
    </div>
  );
}
