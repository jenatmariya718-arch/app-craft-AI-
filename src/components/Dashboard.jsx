import React from 'react';
import { formatINR } from '../utils/currency';
import { translate } from '../i18n';
import { 
  TrendingUp, 
  ShoppingBag, 
  Users, 
  UploadCloud, 
  ArrowUpRight, 
  Clock, 
  CircleDot, 
  Eye, 
  Plus, 
  CheckCircle2, 
  Layout, 
  AlertCircle 
} from 'lucide-react';

export default function Dashboard({ 
  stats, 
  orders, 
  onTriggerUpload, 
  onOpenStorefront,
  hasGeneratedApp,
  hasGeneratedWebsite,
  onOpenWebsitePreview,
  generatedWebsiteName,
  language = 'en'
}) {
  const t = key => translate(language, key);
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t('merchantDashboard')}</h1>
          <p className="text-sm text-slate-500">{t('welcome')}</p>
        </div>
        
        {/* Dynamic status badges */}
        <div className="flex flex-wrap items-center gap-2">
          <button 
            onClick={onOpenStorefront}
            className="flex items-center space-x-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>{t('customerAppReady')}</span>
            <ArrowUpRight className="h-3 w-3" />
          </button>

          {hasGeneratedWebsite ? (
            <button 
              onClick={onOpenWebsitePreview}
              className="flex items-center space-x-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors"
            >
              <Layout className="h-3 w-3 text-indigo-500" />
              <span>{t('website')}: {generatedWebsiteName || "My Store"}</span>
              <Eye className="h-3 w-3" />
            </button>
          ) : (
            <span className="flex items-center space-x-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 border border-slate-200">
              <AlertCircle className="h-3 w-3 text-slate-400" />
              <span>{t('noPublicWebsite')}</span>
            </span>
          )}
        </div>
      </div>

      {/* Grid Stats */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Metric 1 */}
        {stats.revenue > 0 && <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">{t('totalSales')}</span>
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-slate-900">{formatINR(stats.revenue)}</h3>
            <p className="mt-1 flex items-center text-xs text-emerald-600 font-semibold">
              <span>+14.2%</span>
              <span className="ml-1 text-slate-400 font-normal">from yesterday</span>
            </p>
          </div>
        </div>}

        {/* Metric 2 */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">{t('orders')}</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <ShoppingBag className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-slate-900">{stats.ordersCount}</h3>
            <p className="mt-1 flex items-center text-xs text-emerald-600 font-semibold">
              <span>+8.5%</span>
              <span className="ml-1 text-slate-400 font-normal">than typical Tuesdays</span>
            </p>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Active Customers</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-slate-900">{stats.customersCount}</h3>
            <p className="mt-1 flex items-center text-xs text-emerald-600 font-semibold">
              <span>+24 online</span>
              <span className="ml-1 text-slate-400 font-normal">shopping right now</span>
            </p>
          </div>
        </div>
      </div>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ['Today sales', stats.todaySales],
            ['Weekly sales', stats.weeklySales],
            ['Monthly sales', stats.monthlySales]
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-indigo-100 bg-white p-4 shadow-sm"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p><p className="mt-2 text-lg font-black text-slate-900">{formatINR(value || 0)}</p></div>
          ))}
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between"><p className="text-xs font-bold text-slate-800">Payment mix</p><span className="text-[10px] text-slate-400">Orders</span></div>
          <div className="mt-3 flex items-center gap-4">
            <div
              className="h-16 w-16 rounded-full"
              style={{
                background: `conic-gradient(#14b8a6 0 ${((stats.cashOrders || 0) / Math.max((stats.cashOrders || 0) + (stats.onlineOrders || 0), 1)) * 100}%, #38bdf8 ${((stats.cashOrders || 0) / Math.max((stats.cashOrders || 0) + (stats.onlineOrders || 0), 1)) * 100}% 100%)`
              }}
            />
            <div className="space-y-1 text-[10px] text-slate-500"><p><span className="mr-1 inline-block h-2 w-2 rounded-full bg-teal-500" />Cash: {stats.cashOrders || 0}</p><p><span className="mr-1 inline-block h-2 w-2 rounded-full bg-sky-400" />Online: {stats.onlineOrders || 0}</p></div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-5">
            <h2 className="text-base font-bold text-slate-900">Recent Orders</h2>
            <p className="mt-1 text-xs text-slate-500">Live feed of orders coming from your channels</p>
          </div>
          <div className="divide-y divide-slate-100">
            {orders.length === 0 ? (
              <div className="px-6 py-12 text-center text-slate-400">
                <p className="text-sm">No orders yet.</p>
                <p className="mt-1 text-xs">Once you launch your Customer Ordering App, orders placed there will appear here.</p>
              </div>
            ) : (
              orders.map((order) => (
                  <div key={order.id} className="p-4 hover:bg-slate-50/50 transition-colors flex items-center justify-between">
                    <div className="flex items-center space-x-3.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 font-bold text-xs">
                        {order.customerName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-semibold text-sm text-slate-800">{order.customerName}</span>
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono font-medium">#{order.id.slice(-6)}</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {order.items.map(it => `${it.name} (x${it.quantity})`).join(', ')}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-bold text-sm text-slate-800 block">{formatINR(order.totalAmount)}</span>
                      <span className={`inline-flex items-center space-x-1 rounded-full px-2 py-0.5 text-[10px] font-medium border ${order.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        <span>{order.status === 'completed' ? 'Paid · Completed' : `Awaiting cash · ${order.status || 'Pending'}`}</span>
                      </span>
                    </div>
                  </div>
              ))
            )}
            </div>
          </div>

        {/* Right Column: Side features (Photo Uploader prompt and Storefront channels) */}
        <div className="space-y-6">
          
          {/* Photo To App Quick Launcher */}
          <div className="rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50/70 via-indigo-50/20 to-white p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white mb-4 shadow-sm">
                <UploadCloud className="h-5.5 w-5.5" />
              </div>
              <h3 className="font-semibold text-slate-900 text-base">Photo to Customer App</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Have a paper menu, list of items, or catalog? Take a photo of it, upload it here, and our vision AI will instant-build an ordering portal with a full login system for your customers!
              </p>
            </div>
            
            <button
              onClick={onTriggerUpload}
              className="mt-6 flex w-full items-center justify-center space-x-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow hover:bg-indigo-700 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              <span>Scan Catalog Photo</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>

          {/* Active Sales Channels Integration */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="font-semibold text-slate-900 text-sm">Active Channels</h3>
            
            <div className="space-y-3">
              {/* Channel 1: Generated Customer Ordering App */}
              <div className="flex items-center justify-between border border-emerald-100 bg-emerald-50/30 rounded-xl p-3.5 hover:bg-emerald-50/50 transition-colors">
                  <div className="flex items-center space-x-3">
                    <div className="h-8 w-8 rounded bg-emerald-500 flex items-center justify-center text-white font-bold text-xs">APP</div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">Customer Ordering App</h4>
                      <p className="text-[10px] text-slate-500">Live ordering active</p>
                    </div>
                  </div>
                  <button 
                    onClick={onOpenStorefront}
                    className="text-xs font-semibold text-emerald-700 hover:underline flex items-center"
                  >
                    Open <ArrowUpRight className="h-3 w-3 ml-0.5" />
                  </button>
                </div>

              {/* Channel 2: Generated Public Website */}
              {hasGeneratedWebsite ? (
                <div className="flex items-center justify-between border border-indigo-100 bg-indigo-50/30 rounded-xl p-3.5 hover:bg-indigo-50/50 transition-colors">
                  <div className="flex items-center space-x-3">
                    <div className="h-8 w-8 rounded bg-indigo-500 flex items-center justify-center text-white font-bold text-xs">WEB</div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">{generatedWebsiteName || "Public Storefront"}</h4>
                      <p className="text-[10px] text-slate-500">Theme customizer active</p>
                    </div>
                  </div>
                  <button 
                    onClick={onOpenWebsitePreview}
                    className="text-xs font-semibold text-indigo-700 hover:underline flex items-center"
                  >
                    Edit <ArrowUpRight className="h-3 w-3 ml-0.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between border border-slate-100 rounded-xl p-3.5 opacity-60">
                  <div className="flex items-center space-x-3">
                    <div className="h-8 w-8 rounded bg-slate-300 flex items-center justify-center text-slate-500 font-bold text-xs">WEB</div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-700">Public Shop Website</h4>
                      <p className="text-[10px] text-slate-400">Offline</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => onTriggerWebsite('grocery')}
                    className="text-xs font-semibold text-indigo-600 hover:underline flex items-center"
                  >
                    Create <Plus className="h-3.5 w-3.5 ml-0.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

        </div>
      </section>
    </div>
  );
}
