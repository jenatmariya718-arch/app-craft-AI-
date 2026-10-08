import React, { useRef, useState } from 'react';
import { ArrowLeft, Package, Plus, Search, Save, Trash2 } from 'lucide-react';
import { formatINR } from '../utils/currency';

export default function ProductCatalog({ products, onSaveProducts, onBackToDashboard, language = 'en' }) {
  const [draftProducts, setDraftProducts] = useState(products);
  const [searchTerm, setSearchTerm] = useState('');
  const nextProductId = useRef(0);
  const isTamil = language === 'ta';
  const filteredProducts = draftProducts.filter(product => `${product.name} ${product.category}`.toLowerCase().includes(searchTerm.toLowerCase()));

  const updateProduct = (productId, field, value) => {
    setDraftProducts(previous => previous.map(product => (
      product.id === productId
        ? { ...product, [field]: field === 'price' || field === 'stock' ? Number(value) || 0 : value }
        : product
    )));
  };

  const addProduct = () => {
    const id = window.crypto?.randomUUID?.() || `manual-${Date.now()}-${nextProductId.current++}`;
    setDraftProducts(previous => [...previous, {
      id,
      name: isTamil ? 'புதிய பொருள்' : 'New product',
      category: isTamil ? 'மற்றவை' : 'Other',
      price: 0,
      stock: 0
    }]);
    setSearchTerm('');
  };

  const removeProduct = productId => {
    setDraftProducts(previous => previous.filter(product => product.id !== productId));
  };

  const saveProducts = () => {
    onSaveProducts(draftProducts);
  };

  return (
    <div className="dashboard-canvas space-y-5 animate-page-enter">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-rose-600"><Package className="h-3 w-3" /> {isTamil ? 'பொருள் catalog' : 'Product catalog'}</div>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">{isTamil ? 'Products dashboard' : 'Products dashboard'}</h1>
          <p className="mt-1 text-sm text-slate-500">{isTamil ? 'உங்கள் catalog, விலை மற்றும் stock-ஐ நிர்வகிக்கவும்.' : 'Manage your catalog, pricing, and stock from one place.'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={onBackToDashboard} className="dashboard-action"><ArrowLeft className="h-3.5 w-3.5" /> {isTamil ? 'Dashboard' : 'Dashboard'}</button>
          <button type="button" onClick={saveProducts} className="dashboard-action dashboard-action-primary"><Save className="h-3.5 w-3.5" /> {isTamil ? 'Save catalog' : 'Save catalog'}</button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="dashboard-kpi dashboard-kpi-violet"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Products</p><p className="dashboard-kpi-value mt-3 text-2xl font-black">{draftProducts.length}</p><p className="mt-1 text-[10px] font-semibold text-slate-500">In your catalog</p></div>
        <div className="dashboard-kpi dashboard-kpi-emerald"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Stock units</p><p className="dashboard-kpi-value mt-3 text-2xl font-black">{draftProducts.reduce((total, product) => total + (Number(product.stock) || 0), 0)}</p><p className="mt-1 text-[10px] font-semibold text-slate-500">Available inventory</p></div>
        <div className="dashboard-kpi dashboard-kpi-amber"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Catalog value</p><p className="dashboard-kpi-value mt-3 text-2xl font-black">{formatINR(draftProducts.reduce((total, product) => total + ((Number(product.price) || 0) * (Number(product.stock) || 0)), 0))}</p><p className="mt-1 text-[10px] font-semibold text-slate-500">Price x stock</p></div>
      </div>

      <div className="dashboard-panel overflow-hidden p-0">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div><h2>Catalog items</h2><p>Edit product details directly.</p></div>
          <div className="flex gap-2">
            <div className="relative"><Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" /><input value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder="Search products" className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-rose-300 sm:w-52" /></div>
            <button type="button" onClick={addProduct} className="dashboard-action dashboard-action-primary"><Plus className="h-3.5 w-3.5" /> {isTamil ? 'பொருள் சேர்க்க' : 'Add product'}</button>
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {filteredProducts.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              <p>{draftProducts.length === 0 ? (isTamil ? 'இன்னும் பொருட்கள் சேர்க்கப்படவில்லை.' : 'No products in your catalog yet.') : (isTamil ? 'பொருட்கள் எதுவும் கிடைக்கவில்லை.' : 'No products found.')}</p>
              {draftProducts.length === 0 && <button type="button" onClick={addProduct} className="dashboard-action dashboard-action-primary mt-4"><Plus className="h-3.5 w-3.5" /> {isTamil ? 'முதல் பொருளைச் சேர்க்கவும்' : 'Add your first product'}</button>}
            </div>
          ) : filteredProducts.map((product, productIndex) => (
            <div key={product.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[42px_1.5fr_1fr_120px_110px_40px] sm:items-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-50 text-xs font-black text-rose-700">{String(productIndex + 1).padStart(2, '0')}</span>
              <label className="text-xs font-bold text-slate-500">Name<input value={product.name} onChange={event => updateProduct(product.id, 'name', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-rose-300" /></label>
              <label className="text-xs font-bold text-slate-500">Category<input value={product.category} onChange={event => updateProduct(product.id, 'category', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-rose-300" /></label>
              <label className="text-xs font-bold text-slate-500">Price<input type="number" min="0" step="0.01" value={product.price} onChange={event => updateProduct(product.id, 'price', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-rose-300" /></label>
              <label className="text-xs font-bold text-slate-500">Stock<input type="number" min="0" value={product.stock} onChange={event => updateProduct(product.id, 'stock', event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-rose-300" /></label>
              <button type="button" onClick={() => removeProduct(product.id)} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Remove product" aria-label={`Remove ${product.name}`}><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
