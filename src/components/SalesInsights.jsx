import React from 'react';
import { ArrowLeft, BarChart3, CalendarDays, Clock3, CreditCard, Package, ShoppingCart, TrendingDown, TrendingUp, Users, XCircle } from 'lucide-react';
import { formatINR } from '../utils/currency';
import { translate } from '../i18n';

export default function SalesInsights({ products, orders, onBackToDashboard, language = 'en' }) {
  const t = key => translate(language, key);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(startOfToday);
  startOfWeek.setDate(startOfToday.getDate() - 6);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const completedOrders = orders.filter(order => order.status === 'completed');
  const revenueSince = startDate => completedOrders.reduce((total, order) => new Date(order.timestamp) >= startDate ? total + (order.totalAmount || 0) : total, 0);
  const todaySales = revenueSince(startOfToday);
  const weeklySales = revenueSince(startOfWeek);
  const monthlySales = revenueSince(startOfMonth);
  const cancelledOrders = orders.filter(order => order.status === 'cancelled').length;
  const customerCount = new Set(orders.map(order => order.customerName).filter(Boolean)).size;
  const cashOrders = orders.filter(order => (order.paymentMethod || 'cash').toLowerCase() === 'cash').length;
  const onlineOrders = orders.filter(order => ['online', 'card', 'upi'].includes((order.paymentMethod || '').toLowerCase())).length;
  const orderHours = orders.reduce((hours, order) => {
    const hour = new Date(order.timestamp).getHours();
    hours[hour] = (hours[hour] || 0) + 1;
    return hours;
  }, {});
  const peakHour = Object.entries(orderHours).sort(([, first], [, second]) => second - first)[0]?.[0];
  const peakOrderingTime = peakHour === undefined ? 'No orders yet' : `${String(Number(peakHour)).padStart(2, '0')}:00 - ${String(Number(peakHour) + 1).padStart(2, '0')}:00`;
  const salesByProduct = products.map(product => {
    const sales = orders.filter(order => order.status === 'completed').reduce((summary, order) => {
      order.items.forEach(item => {
        if (item.id === product.id || item.name === product.name) {
          summary.quantity += item.quantity || 0;
          summary.revenue += (item.price || product.price || 0) * (item.quantity || 0);
          summary.orders += 1;
        }
      });
      return summary;
    }, { quantity: 0, revenue: 0, orders: 0 });

    return { ...product, ...sales };
  });

  const bestSellers = [...salesByProduct]
    .filter(product => product.quantity > 0)
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue);
  const notSelling = salesByProduct.filter(product => product.quantity === 0);
  const highestQuantity = bestSellers[0]?.quantity || 1;
  const recentPeriodStart = new Date(now);
  recentPeriodStart.setDate(now.getDate() - 30);
  const previousPeriodStart = new Date(now);
  previousPeriodStart.setDate(now.getDate() - 60);
  const forecastProducts = salesByProduct.map(product => {
    const getQuantitySince = startDate => completedOrders.reduce((quantity, order) => {
      if (new Date(order.timestamp) < startDate) return quantity;
      return quantity + order.items.reduce((itemQuantity, item) => (
        item.id === product.id || item.name === product.name ? itemQuantity + (item.quantity || 0) : itemQuantity
      ), 0);
    }, 0);
    const recentQuantity = getQuantitySince(recentPeriodStart);
    const previousQuantity = completedOrders.reduce((quantity, order) => {
      const orderDate = new Date(order.timestamp);
      if (orderDate < previousPeriodStart || orderDate >= recentPeriodStart) return quantity;
      return quantity + order.items.reduce((itemQuantity, item) => (
        item.id === product.id || item.name === product.name ? itemQuantity + (item.quantity || 0) : itemQuantity
      ), 0);
    }, 0);
    const trend = previousQuantity ? recentQuantity / previousQuantity : recentQuantity ? 1 : 0;
    return {
      ...product,
      recentQuantity,
      previousQuantity,
      projectedQuantity: Math.round(recentQuantity * Math.min(Math.max(trend, 0.5), 1.5))
    };
  }).filter(product => product.recentQuantity > 0 || product.previousQuantity > 0);
  const forecastAscending = [...forecastProducts].sort((a, b) => a.projectedQuantity - b.projectedQuantity);
  const forecastDescending = [...forecastProducts].sort((a, b) => b.projectedQuantity - a.projectedQuantity);
  const forecastMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1).toLocaleDateString('en-IN', { month: 'long' });
  const today = new Date();
  const weeklyRevenue = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setHours(0, 0, 0, 0);
    date.setDate(today.getDate() - (6 - index));
    const revenue = orders.reduce((total, order) => {
      const orderDate = new Date(order.timestamp);
      return order.status === 'completed' && orderDate.toDateString() === date.toDateString() ? total + (order.totalAmount || 0) : total;
    }, 0);
    return {
      label: date.toLocaleDateString('en-IN', { weekday: 'short' }),
      date: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      revenue
    };
  });
  const highestDailyRevenue = Math.max(...weeklyRevenue.map(day => day.revenue), 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-indigo-600" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t('sales')}</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">See which products customers buy most and which need attention.</p>
        </div>
        <button
          onClick={onBackToDashboard}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Dashboard
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Today sales', formatINR(todaySales), CalendarDays, 'text-indigo-600'],
          ['Weekly sales', formatINR(weeklySales), TrendingUp, 'text-emerald-600'],
          ['Monthly sales', formatINR(monthlySales), ShoppingCart, 'text-amber-600'],
          ['Customers', customerCount, Users, 'text-sky-600'],
          ['Peak ordering time', peakOrderingTime, Clock3, 'text-violet-600'],
          ['Cancelled orders', cancelledOrders, XCircle, 'text-rose-600'],
          ['Cash orders', cashOrders, CreditCard, 'text-teal-600'],
          ['Online orders', onlineOrders, CreditCard, 'text-cyan-600']
        ].map(([label, value, Icon, color]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p><Icon className={`h-4 w-4 ${color}`} /></div>
            <p className="mt-2 text-lg font-black text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4"><p className="text-[10px] font-bold uppercase tracking-wide text-emerald-600">Best-selling product</p><p className="mt-1 text-sm font-bold text-slate-800">{bestSellers[0]?.name || 'No completed sales yet'}</p><p className="text-[10px] text-slate-500">{bestSellers[0] ? `${bestSellers[0].quantity} units sold` : ''}</p></div>
        <div className="rounded-xl border border-amber-100 bg-amber-50/40 p-4"><p className="text-[10px] font-bold uppercase tracking-wide text-amber-600">Least-selling product</p><p className="mt-1 text-sm font-bold text-slate-800">{notSelling[0]?.name || salesByProduct.filter(product => product.quantity > 0).sort((a, b) => a.quantity - b.quantity)[0]?.name || 'No products yet'}</p><p className="text-[10px] text-slate-500">{notSelling[0] ? 'No completed sales' : 'Lowest completed sales'}</p></div>
      </div>

      <section className="rounded-xl border border-sky-100 bg-white shadow-sm">
        <div className="flex flex-col gap-1 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900"><CalendarDays className="h-4 w-4 text-sky-600" /> Next month forecast</h2>
            <p className="text-[10px] text-slate-500">Based on completed sales from the last 60 days</p>
          </div>
          <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-sky-700">{forecastMonth}</span>
        </div>
        {forecastProducts.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">Complete a few customer orders to see next-month product predictions.</div>
        ) : (
          <div className="grid gap-4 p-5 md:grid-cols-2">
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
              <div className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-emerald-600" /><h3 className="text-xs font-bold text-emerald-800">Likely to sell more</h3></div>
              <p className="mt-1 text-[10px] text-slate-500">Keep stock ready for next month</p>
              <div className="mt-4 space-y-3">
                {forecastDescending.slice(0, 3).map(product => <div key={product.id} className="flex items-center justify-between gap-3"><span className="min-w-0 truncate text-xs font-bold text-slate-800">{product.name}</span><span className="flex-shrink-0 text-[10px] font-bold text-emerald-700">~{product.projectedQuantity} units</span></div>)}
              </div>
            </div>
            <div className="rounded-xl border border-amber-100 bg-amber-50/40 p-4">
              <div className="flex items-center gap-2"><TrendingDown className="h-4 w-4 text-amber-600" /><h3 className="text-xs font-bold text-amber-800">Likely to sell less</h3></div>
              <p className="mt-1 text-[10px] text-slate-500">Consider a promotion or smaller restock</p>
              <div className="mt-4 space-y-3">
                {forecastAscending.slice(0, 3).map(product => <div key={product.id} className="flex items-center justify-between gap-3"><span className="min-w-0 truncate text-xs font-bold text-slate-800">{product.name}</span><span className="flex-shrink-0 text-[10px] font-bold text-amber-700">~{product.projectedQuantity} units</span></div>)}
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-indigo-100 bg-white shadow-sm">
        <div className="flex flex-col gap-1 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Weekly revenue</h2>
            <p className="text-[10px] text-slate-500">Revenue from completed customer orders over the last 7 days</p>
          </div>
          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-700">
            {formatINR(weeklyRevenue.reduce((total, day) => total + day.revenue, 0))} this week
          </span>
        </div>
        <div className="grid grid-cols-7 gap-2 px-5 py-5">
          {weeklyRevenue.map(day => (
            <div key={day.date} className="flex min-w-0 flex-col items-center gap-2">
              <span className="h-5 text-center text-[9px] font-bold text-slate-700">{day.revenue > 0 ? formatINR(day.revenue) : ''}</span>
              <div className="flex h-32 w-full items-end justify-center rounded-lg bg-slate-50 px-1">
                <div
                  className={`w-full max-w-8 rounded-t-md ${day.revenue > 0 ? 'bg-indigo-500' : 'bg-slate-200'}`}
                  style={{ height: `${day.revenue > 0 ? Math.max(10, (day.revenue / highestDailyRevenue) * 100) : 8}%` }}
                  title={`${day.date}: ${formatINR(day.revenue)}`}
                />
              </div>
              <span className="text-[10px] font-bold text-slate-600">{day.label}</span>
              <span className="text-[9px] text-slate-400">{day.date}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-xl border border-emerald-100 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
            <TrendingUp className="h-4 w-4 text-emerald-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Products selling now</h2>
                <p className="text-[10px] text-slate-500">Every product with at least one completed sale</p>
            </div>
          </div>
          {bestSellers.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">No customer sales yet. Completed orders will appear here.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {bestSellers.map((product, index) => (
                <div key={product.id} className="px-5 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-xs font-bold text-emerald-700">{index + 1}</span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-800">{product.name}</p>
                        <p className="text-[10px] text-slate-400">{product.category} · {product.orders} order{product.orders === 1 ? '' : 's'}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-slate-800">{product.quantity} sold</p>
                      <p className="text-[10px] text-emerald-600">{formatINR(product.revenue)}</p>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.max(8, (product.quantity / highestQuantity) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-xl border border-amber-100 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
            <TrendingDown className="h-4 w-4 text-amber-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Not selling yet</h2>
              <p className="text-[10px] text-slate-500">Products with no completed sales</p>
            </div>
          </div>
          {notSelling.length === 0 ? (
            <div className="p-8 text-center text-xs text-emerald-600">Every catalog product has a sale.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {notSelling.map(product => (
                <div key={product.id} className="flex items-center justify-between gap-3 px-5 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                      <Package className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-800">{product.name}</p>
                      <p className="text-[10px] text-slate-400">{product.category} · {formatINR(product.price)}</p>
                    </div>
                  </div>
                  <span className="flex-shrink-0 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700">No sales</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
