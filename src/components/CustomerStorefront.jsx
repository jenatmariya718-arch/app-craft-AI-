import React, { useEffect, useState } from 'react';
import { formatINR } from '../utils/currency';
import { getProductImagePlaceholder } from '../utils/productImage';
import { translate } from '../i18n';
import { apiUrl } from '../utils/api';
import ThemeToggle from './ThemeToggle';
import { 
  ShoppingBag, 
  User, 
  LogIn, 
  Search, 
  ShoppingBag as CartIcon, 
  Minus, 
  Plus, 
  X, 
  ArrowLeft, 
  CheckCircle,
  LogOut,
  CreditCard,
  Clock,
  MapPin,
  Phone,
  Mail
} from 'lucide-react';

export default function CustomerStorefront({ 
  businessId,
  products, 
  storeName, 
  onPlaceOrder, 
  onBackToDashboard,
  guestMode = false,
  publicMode = false,
  websiteConfig = null,
  language = 'en',
  onLanguageChange,
  theme = 'light',
  onToggleTheme
}) {
  const t = key => translate(language, key);
  const publicTheme = {
    bg: 'from-indigo-700 via-indigo-600 to-slate-900',
    text: 'text-indigo-600',
    activeBg: 'bg-indigo-600',
    hoverBg: 'hover:bg-indigo-700',
    ...(websiteConfig?.selectedTheme || {})
  };
  const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [generatedImages, setGeneratedImages] = useState({});

    useEffect(() => {
      let cancelled = false;
      const missingProducts = products.filter(product => !product.image && !generatedImages[product.id]);
      Promise.all(missingProducts.map(async product => {
        try {
          const response = await fetch(apiUrl('/api/generate-product-image'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: product.name, category: product.category })
          });
          if (!response.ok) return null;
          const data = await response.json();
          return data.image ? [product.id, data.image] : null;
        } catch {
          return null;
        }
      })).then(results => {
        if (cancelled) return;
        const images = Object.fromEntries(results.filter(Boolean));
        if (Object.keys(images).length) setGeneratedImages(previous => ({ ...previous, ...images }));
      });
      return () => { cancelled = true; };
    }, [products]);
  const [authMode, setAuthMode] = useState(null); // 'login' or 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [authError, setAuthError] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [lastPlacedOrderId, setLastPlacedOrderId] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [isNewsletterSubscribed, setIsNewsletterSubscribed] = useState(false);

  useEffect(() => {
    if (!authMode && !isCartOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [authMode, isCartOpen]);

  useEffect(() => {
    if (!authMode && !isCartOpen) return undefined;
    const closeOverlay = event => {
      if (event.key !== 'Escape') return;
      if (authMode) setAuthMode(null);
      else setIsCartOpen(false);
    };
    window.addEventListener('keydown', closeOverlay);
    return () => window.removeEventListener('keydown', closeOverlay);
  }, [authMode, isCartOpen]);

  // Extract unique categories
  const categories = ['All', ...new Set(products.map(p => p.category))];

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          product.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    const normalizedEmail = email.trim().toLowerCase();
    if (authMode === 'register' && (!name.trim() || !normalizedEmail || !password)) {
      setAuthError('Enter your name, email, and password.');
      return;
    }
    const response = await fetch(apiUrl(`/api/stores/${businessId}/customers/auth`), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: normalizedEmail, password, name, phone, mode: authMode })
    });
    const data = await response.json();
    if (!response.ok) { setAuthError(data.error || 'Email or password is incorrect.'); return; }
    const account = data.customer;
    setCurrentUser(account);
    setIsLoggedIn(true);
    setAuthMode(null);
  };

  const handleAddToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const handleUpdateQuantity = (id, amount) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.id === id) {
          const newQty = item.quantity + amount;
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        }

        return item;
      }).filter(Boolean);
    });
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!isLoggedIn) {
      setIsCartOpen(false);
      setAuthMode('login');
      setAuthError('Sign in or create a customer account before placing an order.');
      return;
    }

    const orderId = 'ORD-' + Math.random().toString(36).substr(2, 9).toUpperCase();
    const orderData = {
      id: orderId,
      customerName: currentUser ? currentUser.name : 'Guest User',
      customerPhone: phone,
      items: cart,
      totalAmount: getCartTotal(),
      timestamp: new Date(),
      paymentMethod,
      status: 'pending'
    };

    try {
      await onPlaceOrder(orderData);
    } catch {
      setAuthError('The order could not be saved. Please check your connection and try again.');
      return;
    }
    setLastPlacedOrderId(orderId);
    setCart([]);
    setIsCartOpen(false);
    setOrderComplete(true);
  };

  if (orderComplete) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center bg-slate-50 p-4 animate-page-enter">
        <div className="max-w-md w-full bg-white rounded-2xl p-8 border border-slate-100 shadow-xl text-center space-y-6">
          <div className="h-16 w-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle className="h-10 w-10 animate-bounce" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-800">{t('orderSuccess')}</h2>
            <p className="text-xs text-slate-400 mt-1">{t('thankPurchase')} {lastPlacedOrderId}.</p>
            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3.5 mt-4 text-left text-xs text-indigo-700">
              <span className="font-bold block mb-1">💡 Real-time Dashboard Sync:</span>
              This order has been sent to the Merchant Dashboard. You can go back now and check the sales revenue and order feeds!
            </div>
          </div>
          <div className="flex flex-col gap-2 pt-2">
            <button
              onClick={() => setOrderComplete(false)}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow transition-all"
            >
              Continue Shopping
            </button>
            <button
              onClick={onBackToDashboard}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-all flex items-center justify-center space-x-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
                <span>{t('backDashboard')}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 storefront-shell">
      
      {/* Store Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200/80 px-4 py-3 shadow-sm">
        <div className="storefront-header-inner max-w-6xl mx-auto flex items-center justify-between">
          <div className="storefront-header-brand flex items-center space-x-3">
            <button 
              onClick={onBackToDashboard}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              title="Return to merchant view"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="storefront-store-name text-base font-bold text-slate-800 tracking-tight">{storeName || "AI Generated Storefront"}</h1>
                <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-1.5 py-0.5 rounded border border-indigo-100/50">{t('customerView')}</span>
            </div>
          </div>

          <div className="storefront-header-actions flex items-center space-x-2">
            {onLanguageChange && (
              <div className="flex">
                <button type="button" onClick={() => onLanguageChange('en')} className={`rounded-l-lg border px-2 py-1.5 text-[10px] font-bold ${language === 'en' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 text-slate-500'}`}>EN</button>
                <button type="button" onClick={() => onLanguageChange('ta')} className={`-ml-px rounded-r-lg border px-2 py-1.5 text-[10px] font-bold ${language === 'ta' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 text-slate-500'}`}>தமிழ்</button>
              </div>
            )}
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            {isLoggedIn ? (
              <div className="flex items-center space-x-2.5">
                <div className="flex items-center space-x-1.5 text-xs text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
                  <User className="h-3.5 w-3.5 text-slate-400" />
                  <span className="font-semibold">{currentUser?.name}</span>
                </div>
                <button 
                  onClick={() => {
                    setIsLoggedIn(false);
                    setCurrentUser(null);
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 transition-colors"
                  title="Logout"
                >
                  <LogOut className="h-4.5 w-4.5" />
                </button>
              </div>
            ) : (
              <button 
                onClick={() => setAuthMode('login')}
                className="storefront-login-button flex items-center space-x-1 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3.5 py-2 rounded-xl transition-all border border-indigo-100"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>{t('customerLogin')}</span>
              </button>
            )}

            <button 
              onClick={() => setIsCartOpen(true)}
              className={`storefront-cart-button relative flex h-10 w-10 items-center justify-center rounded-xl ${publicTheme.activeBg} ${publicTheme.hoverBg} text-white shadow-sm hover:shadow transition-all`}
            >
              <CartIcon className="h-5 w-5" />
              {cart.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white ring-2 ring-white">
                  {cart.reduce((sum, item) => sum + item.quantity, 0)}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Catalog View */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        {websiteConfig && (
          <div className={`mb-6 rounded-xl bg-gradient-to-r ${publicTheme.bg} px-4 py-3 text-center text-xs font-bold text-white`}>
            {websiteConfig.promoText}
          </div>
        )}

        {publicMode && (
          <section className={`relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-br ${publicTheme.bg} px-6 py-12 text-white shadow-xl animate-gradient-shift ambient-panel md:px-12 md:py-16`}>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-white/70">Welcome to {storeName}</p>
            <h2 className="mt-3 max-w-3xl text-3xl font-black tracking-tight md:text-5xl">{websiteConfig?.heroTitle || 'Fresh choices, thoughtfully made for your day.'}</h2>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-white/80 md:text-base">{websiteConfig?.heroSubtitle || 'Explore the full storefront, discover products, and place your order.'}</p>
            <a href="#store-products" className={`mt-7 inline-flex rounded-xl bg-white px-4 py-2.5 text-xs font-bold ${publicTheme.text} shadow motion-button shine-button hover:bg-indigo-50`}>Explore products</a>
          </section>
        )}

        {publicMode && (
          <section className="mb-8 grid gap-3 sm:grid-cols-3 stagger-children">
            {(websiteConfig?.benefits || ['Thoughtfully selected', 'Simple ordering', 'Cash or online payment']).map((benefit, index) => (
              <div key={benefit} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm motion-card">
                <span className={`text-xs font-black ${publicTheme.text}`}>0{index + 1}</span>
                <p className="mt-2 text-sm font-bold text-slate-800">{benefit}</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">A clear customer experience from browsing to order confirmation.</p>
              </div>
            ))}
          </section>
        )}

        {publicMode && (
          <section className="mb-8 rounded-2xl border border-slate-200 bg-white px-6 py-8 text-center shadow-sm">
            <p className={`text-[10px] font-bold uppercase tracking-[0.2em] ${publicTheme.text}`}>A better way to shop</p>
            <h3 className="mt-2 text-2xl font-black text-slate-900">{websiteConfig?.storyTitle || 'Made for the way you shop today'}</h3>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-500">{websiteConfig?.storyText || 'Thoughtfully selected products and a simple way to order whenever you need us.'}</p>
          </section>
        )}

        <div id="store-products">
        
        {/* Category list & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex items-center space-x-2 overflow-x-auto whitespace-nowrap pb-2 md:pb-0 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                  className={`text-xs font-semibold px-4 py-2 rounded-xl transition-all ${
                  selectedCategory === cat 
                    ? `${publicTheme.activeBg} text-white shadow-sm` 
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
                  <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t('searchProducts')}
              className="w-full rounded-xl border border-slate-200 bg-white px-9 py-2 text-xs focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 soft-focus"
            />
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          </div>
        </div>

        {/* Product Cards Grid */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-400">
            <ShoppingBag className="h-12 w-12 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-semibold">No items found matching the filter.</p>
          </div>
        ) : (
          <div className="product-pin-grid grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 stagger-children">
            {filteredProducts.map((product, productIndex) => (
              <div 
                key={product.id} 
                className={`product-pin-card product-pin-card-${productIndex % 6} flex flex-col justify-between motion-card`}
              >
                <span className="product-pin" aria-hidden="true" />
                <div>
                  <div className="flex items-start justify-between gap-3 pr-8">
                    <div>
                      <span className="product-pin-number">{String(productIndex + 1).padStart(2, '0')}</span>
                      <p className="product-pin-category">{product.category}</p>
                    </div>
                    <div className="product-pin-icon"><ShoppingBag className="h-4 w-4" /></div>
                  </div>
                  <h3 className="mt-5 min-h-12 text-lg font-black leading-tight text-slate-900">{product.name}</h3>
                </div>
                
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-black/10 pt-3">
                  <span className="text-base font-black text-slate-900">{formatINR(product.price)}</span>
                  <button
                    onClick={() => handleAddToCart(product)}
                    disabled={product.stock <= 0}
                    className={`product-add-button ${publicTheme.activeBg} ${publicTheme.hoverBg} text-white rounded-lg px-3 py-1.5 text-xs font-bold disabled:opacity-50 flex items-center space-x-1 transition-colors`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t('add')}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        </div>

        {publicMode && (
          <section className={`mt-8 rounded-2xl bg-gradient-to-br ${publicTheme.bg} px-6 py-10 text-center text-white`}>
            <h3 className="text-2xl font-black">{websiteConfig?.ctaTitle || 'Ready to discover your new favourites?'}</h3>
            <p className="mx-auto mt-2 max-w-xl text-sm text-white/80">{websiteConfig?.ctaText || 'Explore the store and place your order today.'}</p>
            <a href="#store-products" className={`mt-5 inline-flex rounded-xl bg-white px-4 py-2.5 text-xs font-bold ${publicTheme.text}`}>Shop now</a>
          </section>
        )}

        {websiteConfig && (
          <section className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-8">
            <div className="text-center">
              <h3 className="text-lg font-bold text-slate-800">What Our Customers Say</h3>
              <p className="mt-1 text-sm text-slate-500">Hear directly from our customers</p>
            </div>
            <blockquote className="mx-auto mt-5 max-w-2xl rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm">
              <div className="text-amber-400" aria-label="5 out of 5 stars">★★★★★</div>
              <p className="mt-2 text-sm italic leading-6 text-slate-600">"{websiteConfig.testimonialText || 'Fresh products, quick service, and a lovely shopping experience.'}"</p>
              <cite className="mt-3 block text-xs font-semibold not-italic text-slate-500">— Store customer</cite>
            </blockquote>
          </section>
        )}

        {websiteConfig && (
          <section className="mt-8 rounded-2xl border border-slate-200 bg-white px-6 py-8">
            <div className="text-center">
              <h3 className="text-lg font-bold text-slate-800">Store Location &amp; Hours</h3>
              <p className="mt-1 text-sm text-slate-500">Drop by and visit us or get in touch</p>
            </div>
            <div className="mx-auto mt-5 grid max-w-3xl gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h4 className="flex items-center gap-2 text-sm font-bold text-slate-700"><Clock className="h-4 w-4 text-slate-400" /> Store Hours</h4>
                <p className="mt-3 text-sm text-slate-600">{websiteConfig.storeHours || 'Monday - Sunday: 8:00 AM - 9:00 PM'}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h4 className="text-sm font-bold text-slate-700">Contact Info</h4>
                <div className="mt-3 space-y-2 text-sm text-slate-600">
                  <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />{websiteConfig.storeAddress || '123 Market Road, Your City'}</p>
                  <a className="flex items-center gap-2 hover:text-slate-900" href={`tel:${websiteConfig.storePhone || '+91 98765 43210'}`}><Phone className="h-4 w-4 shrink-0 text-slate-400" />{websiteConfig.storePhone || '+91 98765 43210'}</a>
                  <a className="flex items-center gap-2 hover:text-slate-900" href={`mailto:hello@${storeName.toLowerCase().replace(/\s+/g, '')}.com`}><Mail className="h-4 w-4 shrink-0 text-slate-400" />hello@{storeName.toLowerCase().replace(/\s+/g, '')}.com</a>
                </div>
              </div>
            </div>
          </section>
        )}

        {websiteConfig && (
          <section className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-8 text-center">
            <div className="mx-auto max-w-md">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">Stay Updated</h3>
              <p className="mt-2 text-sm text-slate-600">{websiteConfig.newsletterText || 'Get new arrivals, restock alerts, and special offers in your inbox.'}</p>
            </div>
            {isNewsletterSubscribed ? (
              <p className="mx-auto mt-4 max-w-xs rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">Subscribed successfully!</p>
            ) : (
              <div className="mx-auto mt-4 flex max-w-md gap-2">
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={event => setNewsletterEmail(event.target.value)}
                  placeholder="Enter your email"
                  aria-label="Email address for newsletter"
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newsletterEmail.trim()) return;
                    setIsNewsletterSubscribed(true);
                    setNewsletterEmail('');
                  }}
                  className={`rounded-xl px-4 py-2 text-sm font-bold text-white ${publicTheme.activeBg} ${publicTheme.hoverBg}`}
                >
                  Subscribe
                </button>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Cart Slide-out sidebar overlay */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={() => setIsCartOpen(false)}></div>
          
          <div className="absolute inset-y-0 right-0 max-w-full flex">
            <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between animate-fade-in-right">
              
              {/* Cart Header */}
              <div className="px-4 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <ShoppingBag className="h-5 w-5 text-indigo-600" />
                  <h2 className="text-base font-bold text-slate-850">{t('shoppingCart')}</h2>
                </div>
                <button onClick={() => setIsCartOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Cart Items */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-450 space-y-2">
                    <CartIcon className="h-12 w-12 text-slate-300" />
                    <p className="text-sm font-semibold">{t('cartEmpty')}</p>
                    <p className="text-xs text-slate-400">{t('addCatalog')}</p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 line-clamp-1">{item.name}</h4>
                        <span className="text-[10px] text-slate-400 block">{formatINR(item.price)} each</span>
                      </div>
                      <div className="flex items-center space-x-2.5">
                        <div className="flex items-center border border-slate-200 rounded-lg">
                          <button 
                            onClick={() => handleUpdateQuantity(item.id, -1)}
                            className="p-1 hover:bg-slate-100 text-slate-500"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="text-xs font-bold px-2">{item.quantity}</span>
                          <button 
                            onClick={() => handleUpdateQuantity(item.id, 1)}
                            className="p-1 hover:bg-slate-100 text-slate-500"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-xs font-bold text-slate-800 w-16 text-right">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Cart Footer / Checkout Form */}
              {cart.length > 0 && (
                  <div className="border-t border-slate-100 p-4 bg-slate-50">
                  <div className="flex items-center justify-between text-sm font-bold text-slate-800 mb-4">
                    <span>Total Amount:</span>
                    <span className={`text-base font-extrabold ${publicTheme.text}`}>{formatINR(getCartTotal())}</span>
                  </div>

                  <form onSubmit={handleCheckout} className="space-y-3">
                    {isLoggedIn && (
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">{t('checkout')}</label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="Phone Number"
                          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <button type="button" onClick={() => setPaymentMethod('cash')} className={`rounded-lg border px-2 py-2 text-[10px] font-bold ${paymentMethod === 'cash' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-500'}`}>
                            {t('cash')}
                          </button>
                          <button type="button" onClick={() => setPaymentMethod('online')} className={`rounded-lg border px-2 py-2 text-[10px] font-bold ${paymentMethod === 'online' ? 'border-sky-500 bg-sky-50 text-sky-700' : 'border-slate-200 bg-white text-slate-500'}`}>
                            {t('online')}
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-400">{paymentMethod === 'cash' ? 'Pay cash at the business.' : 'Online payment selected. Complete payment at the business checkout.'}</p>
                      </div>
                    )}
                    
                    <button
                      type="submit"
                      className={`w-full ${publicTheme.activeBg} ${publicTheme.hoverBg} text-white rounded-xl py-3 text-xs font-bold shadow flex items-center justify-center space-x-1.5 hover:shadow-md transition-all`}
                    >
                      <CreditCard className="h-4.5 w-4.5" />
                      <span>{t('placeOrder')}</span>
                    </button>
                    {authError && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{authError}</p>}
                  </form>
                </div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* Dynamic Login Modal */}
      {authMode !== null && !isLoggedIn && (
        <div className="storefront-overlay bg-slate-900/45 backdrop-blur-sm" onMouseDown={event => { if (event.target === event.currentTarget) setAuthMode(null); }}>
          <div className="storefront-auth-dialog bg-white border border-slate-100 rounded-2xl p-6 shadow-2xl w-full max-w-sm relative" role="dialog" aria-modal="true" aria-labelledby="customer-auth-title">
            <button 
              type="button"
              onClick={() => setAuthMode(null)} 
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
              aria-label="Close sign in"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="text-center mb-6">
              <div className="h-10 w-10 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <User className="h-5 w-5" />
              </div>
              <h2 id="customer-auth-title" className="text-base font-extrabold text-slate-800">
                {authMode === 'login' ? 'Customer Sign In' : 'Create Customer Account'}
              </h2>
              <p className="text-[10px] text-slate-400 mt-0.5">AI-Generated Portal for Store Users</p>
            </div>

            <form onSubmit={handleAuth} className="space-y-3.5">
              {authMode === 'register' && (
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                />
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />

              {authError && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{authError}</p>}

              <button
                type="submit"
                className={`w-full ${publicTheme.activeBg} ${publicTheme.hoverBg} text-white rounded-xl py-2.5 text-xs font-bold shadow transition-all`}
              >
                {authMode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            <div className="border-t border-slate-100 mt-5 pt-4 text-center">
              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === 'login' ? 'register' : 'login');
                  setAuthError('');
                }}
                className="text-[10px] text-slate-500 hover:text-slate-800"
              >
                {authMode === 'login' 
                  ? "Don't have an account? Sign up" 
                  : "Already have an account? Sign in"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}