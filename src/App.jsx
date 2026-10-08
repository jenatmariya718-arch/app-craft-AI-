import React, { useEffect, useRef, useState } from 'react';
import { 
  LayoutDashboard, 
  Bell,
  Sparkles, 
  UploadCloud, 
  ShoppingBag, 
  Globe, 
  HelpCircle,
  TrendingUp,
  MessageSquare,
  BarChart3,
  QrCode,
  UserCog,
  Store,
  UserRound,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings
} from 'lucide-react';
import Dashboard from './components/Dashboard';
import ChatbotJen from './components/ChatbotJen';
import MenuAppGenerator from './components/MenuAppGenerator';
import CustomerStorefront from './components/CustomerStorefront';
import WebsiteBuilder from './components/WebsiteBuilder';
import QRCodeModule from './components/QRCodeModule';
import SalesInsights from './components/SalesInsights';
import StaffOrders from './components/StaffOrders';
import StaffManagement from './components/StaffManagement';
import ProductCatalog from './components/ProductCatalog';
import CustomerDirectory from './components/CustomerDirectory';
import AuthScreen from './components/AuthScreen';
import SplashScreen from './components/SplashScreen';
import ThemeToggle from './components/ThemeToggle';
import { LANGUAGES, getLanguage, translate } from './i18n';
import { apiUrl } from './utils/api';

const INITIAL_PRODUCTS = [
  { id: '1', name: 'Fresh Organic Bananas (1 Bunch)', category: 'Fruits', price: 1.99, stock: 150 },
  { id: '2', name: 'Whole Milk 3.25% Fat (1 Gallon)', category: 'Dairy', price: 3.89, stock: 64 },
  { id: '3', name: 'Farm Fresh Brown Eggs (Dozen)', category: 'Dairy', price: 4.49, stock: 40 },
  { id: '4', name: 'Fresh Strawberries (1 lb)', category: 'Fruits', price: 2.99, stock: 80 },
  { id: '5', name: 'Whole Wheat Bread Loaf', category: 'Bakery', price: 3.49, stock: 30 },
  { id: '6', name: 'Roma Tomatoes (1 lb)', category: 'Vegetables', price: 1.79, stock: 110 }
];

const INITIAL_ORDERS = [];

const getInitialTheme = () => {
  const savedTheme = window.localStorage.getItem('appcraft-theme');
  if (savedTheme === 'dark' || savedTheme === 'light') return savedTheme;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const getBusinessAnalytics = orders => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(startOfToday);
  startOfWeek.setDate(startOfToday.getDate() - 6);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const completedOrders = orders.filter(order => order.status === 'completed');
  const revenueSince = startDate => completedOrders.reduce((total, order) => new Date(order.timestamp) >= startDate ? total + (order.totalAmount || 0) : total, 0);
  const productSales = orders.reduce((summary, order) => {
    if (order.status !== 'completed') return summary;
    order.items.forEach(item => { summary[item.name] = (summary[item.name] || 0) + (item.quantity || 0); });
    return summary;
  }, {});
  const rankedProducts = Object.entries(productSales).sort(([, first], [, second]) => second - first);
  const hourCounts = orders.reduce((summary, order) => {
    const hour = new Date(order.timestamp).getHours();
    summary[hour] = (summary[hour] || 0) + 1;
    return summary;
  }, {});
  const peakHour = Object.entries(hourCounts).sort(([, first], [, second]) => second - first)[0]?.[0];
  return {
    todaySales: revenueSince(startOfToday),
    weeklySales: revenueSince(startOfWeek),
    monthlySales: revenueSince(startOfMonth),
    bestSellingProduct: rankedProducts[0]?.[0] || 'No completed sales yet',
    leastSellingProduct: rankedProducts.at(-1)?.[0] || 'No completed sales yet',
    peakOrderingTime: peakHour === undefined ? 'No orders yet' : `${String(Number(peakHour)).padStart(2, '0')}:00`,
    customerCount: new Set(orders.map(order => order.customerName).filter(Boolean)).size,
    cancelledOrders: orders.filter(order => order.status === 'cancelled').length,
    cashOrders: orders.filter(order => (order.paymentMethod || 'cash').toLowerCase() === 'cash').length,
    onlineOrders: orders.filter(order => ['online', 'card', 'upi'].includes((order.paymentMethod || '').toLowerCase())).length
  };
};

export default function App() {
  const [activeView, setActiveView] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [language, setLanguage] = useState(getLanguage);
  const [theme, setTheme] = useState(getInitialTheme);
  const t = key => translate(language, key);

  const toggleTheme = () => setTheme(currentTheme => currentTheme === 'dark' ? 'light' : 'dark');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem('appcraft-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = LANGUAGES[language].speech === 'ta-IN' ? 'ta' : 'en';
  }, [language]);
  const publicBusinessId = window.location.pathname.match(/^\/store\/([^/]+)\/?$/)?.[1] || null;
  const [publicStore, setPublicStore] = useState(null);
  const [publicStoreError, setPublicStoreError] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const role = currentUser?.role || null;
  const businessId = currentUser?.businessId || (currentUser ? `business-${currentUser.email}` : 'anonymous');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const previousOrderIdsRef = useRef(null);
  const [newOrderNotification, setNewOrderNotification] = useState(null);
  const [backendAvailable, setBackendAvailable] = useState(true);
  const [hasGeneratedApp, setHasGeneratedApp] = useState(true);
  const [hasGeneratedWebsite, setHasGeneratedWebsite] = useState(false);
  const [generatedWebsiteName, setGeneratedWebsiteName] = useState('');
  const [websiteType, setWebsiteType] = useState('grocery');
  const [websiteConfig, setWebsiteConfig] = useState(null);
  const [staffAccounts, setStaffAccounts] = useState([]);

  // Map shop type -> default display name for header
  const SHOP_TYPE_NAMES = {
    grocery: 'Daily Harvest Grocery',
    bakery: 'The Sweet Oven Bakery',
    cafe: 'Aroma Coffee & Brews',
    clothing: 'Urban Thread Boutique',
    restaurant: 'Spice Garden Restaurant',
    pharmacy: 'MedCare Pharmacy',
    electronics: 'TechZone Electronics',
    bookstore: 'PageTurner Bookstore',
    hardware: 'BuildRight Hardware',
    jewelry: 'Radiance Jewelry Studio',
    salon: 'Glamour Beauty Salon',
    florist: 'Bloom & Petal Florist',
    petshop: 'Happy Paws Pet Shop',
    toystore: 'WonderPlay Toy Store',
    furniture: 'CraftHaven Furniture',
    sports: 'ActiveZone Sports Store',
  };

  const [stats, setStats] = useState({
    revenue: 0,
    ordersCount: 0,
    productsCount: INITIAL_PRODUCTS.length,
    customersCount: 0
  });

  const [websiteFeatures, setWebsiteFeatures] = useState({
    promoBanner: false,
    testimonials: false,
    newsletter: false,
    businessHours: false,
    liveChat: false
  });

  useEffect(() => {
    setHasGeneratedApp(true);
    setWebsiteFeatures({
      promoBanner: false,
      testimonials: false,
      newsletter: false,
      businessHours: false,
      liveChat: false
    });
    fetch(apiUrl(`/api/stores/${businessId}/staff`))
      .then(response => response.ok ? response.json() : { staff: [] })
      .then(data => setStaffAccounts(data.staff || []))
      .catch(() => setStaffAccounts([]));
  }, [businessId]);

  useEffect(() => {
    if (publicBusinessId) {
      fetch(apiUrl(`/api/stores/${publicBusinessId}`))
        .then(response => response.ok ? response.json() : Promise.reject(new Error('Store not found')))
        .then(data => setPublicStore(data.store))
        .catch(() => setPublicStoreError('This store is not available yet. Ask the owner to open the app once and generate the QR code again.'));
      return;
    }
    if (!currentUser || !backendAvailable) return;
    const syncBusinessOrders = () => {
      fetch(apiUrl(`/api/stores/${businessId}`))
        .then(response => response.ok ? response.json() : null)
        .then(data => {
          if (!data?.store) return;
          setBackendAvailable(true);
          const nextOrders = data.store.orders || [];
          setProducts(data.store.products || []);
          setGeneratedWebsiteName(data.store.website?.storeName || data.store.shopName || '');
          setWebsiteConfig(data.store.website || null);
          setWebsiteType(data.store.website?.websiteType || 'grocery');
          setHasGeneratedWebsite(Boolean(data.store.website));
          const completedOrders = nextOrders.filter(order => order.status === 'completed');
          const previousOrderIds = previousOrderIdsRef.current;
          if (previousOrderIds) {
            const newOrder = nextOrders.find(order => !previousOrderIds.has(order.id));
            if (newOrder) {
              setNewOrderNotification(newOrder);
              window.setTimeout(() => setNewOrderNotification(null), 7000);
            }
          }
          previousOrderIdsRef.current = new Set(nextOrders.map(order => order.id));
          setOrders(nextOrders);
          setStats(prev => ({
            ...prev,
            revenue: completedOrders.reduce((total, order) => total + (order.totalAmount || 0), 0),
            ordersCount: nextOrders.length,
            customersCount: new Set(nextOrders.map(order => order.customerName)).size
          }));
        })
        .catch(() => setBackendAvailable(false));
    };

    syncBusinessOrders();
    const syncTimer = window.setInterval(syncBusinessOrders, 1000);
    return () => window.clearInterval(syncTimer);
  }, [publicBusinessId, businessId, currentUser, backendAvailable]);

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'owner' || publicBusinessId || !backendAvailable) return;
    fetch(apiUrl(`/api/stores/${businessId}`), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        products,
        shopName: generatedWebsiteName || SHOP_TYPE_NAMES[websiteType] || 'Daily Harvest Grocery',
        ownerName: currentUser.name,
        website: websiteConfig
      })
    }).then(() => setBackendAvailable(true)).catch(() => setBackendAvailable(false));
  }, [currentUser, publicBusinessId, businessId, products, generatedWebsiteName, websiteType, websiteConfig, backendAvailable]);

  const handleSaveProducts = (newProducts) => {
    setProducts(newProducts);
    setStats(prev => ({
      ...prev,
      productsCount: newProducts.length
    }));
    fetch(apiUrl(`/api/stores/${businessId}`), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        products: newProducts,
        shopName: generatedWebsiteName || SHOP_TYPE_NAMES[websiteType] || 'Daily Harvest Grocery',
        ownerName: currentUser?.name || ''
      })
    }).catch(() => {});
  };

  const handleLaunchApp = (storeName) => {
    setHasGeneratedApp(true);
    setActiveView('customer-store');
  };

  const handleGenerateWebsite = (storeName) => {
    setGeneratedWebsiteName(storeName);
    setHasGeneratedWebsite(true);
    setWebsiteType('restaurant');
    setActiveView('website-builder');
  };

  const handlePlaceOrder = async (orderData) => {
    const newOrder = { ...orderData, status: 'pending', paymentMethod: orderData.paymentMethod || 'cash' };
    const response = await fetch(apiUrl(`/api/stores/${businessId}/orders`), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newOrder)
    });
    if (!response.ok) throw new Error('Order could not be saved.');
  };

  const handlePublicPlaceOrder = async (orderData) => {
    const response = await fetch(apiUrl(`/api/stores/${publicBusinessId}/orders`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData)
    });
    if (!response.ok) throw new Error('Order could not be saved.');
  };

  const handleUpdateOrder = (orderId, status) => {
    const completedBy = status === 'completed' ? currentUser?.email?.trim().toLowerCase() || null : null;
    setOrders(prev => {
      const nextOrders = prev.map(order => {
        if (order.id !== orderId) return order;
        const wasCompleted = order.status === 'completed';
        const isCompleted = status === 'completed';
        if (wasCompleted === isCompleted) return { ...order, status };
        setStats(current => ({
          ...current,
          revenue: isCompleted ? current.revenue + order.totalAmount : Math.max(0, current.revenue - order.totalAmount)
        }));
        return { ...order, status, completedBy };
      });
      return nextOrders;
    });
    if (!backendAvailable) return;
    fetch(apiUrl(`/api/stores/${businessId}/orders/${encodeURIComponent(orderId)}`), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, completedBy })
    }).catch(() => setBackendAvailable(false));
  };

  const handleTriggerWebsite = (type, features = null) => {
    setWebsiteType(type);
    if (features) {
      setWebsiteFeatures(prev => ({ ...prev, ...features }));
    } else {
      setWebsiteFeatures({
        promoBanner: false,
        testimonials: false,
        newsletter: false,
        businessHours: false,
        liveChat: false
      });
    }
    setHasGeneratedWebsite(true);
    setActiveView('website-builder');
  };

  const handleSaveWebsite = config => {
    const name = typeof config === 'string' ? config : config.storeName;
    const nextConfig = { ...(typeof config === 'string' ? { storeName: name } : config), websiteType };
    setGeneratedWebsiteName(name);
    setWebsiteConfig(nextConfig);
    setHasGeneratedWebsite(true);
    return fetch(apiUrl(`/api/stores/${businessId}`), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        products,
        shopName: name,
        ownerName: currentUser?.name || '',
        website: nextConfig
      })
    }).then(response => {
      if (!response.ok) throw new Error('Website could not be published.');
      return response.json();
    }).catch(() => {
      setBackendAvailable(false);
      return null;
    });
  };

  const handleAuthenticated = (account) => {
    const accountWithBusiness = account.businessId ? account : { ...account, businessId: `business-${account.email}` };
    setCurrentUser(accountWithBusiness);
    setActiveView(accountWithBusiness.role === 'staff' ? 'staff-orders' : 'dashboard');
  };

  const handleSignOut = () => {
    setCurrentUser(null);
    setActiveView('dashboard');
  };

  const handleLanguageChange = nextLanguage => {
    setLanguage(nextLanguage);
    document.documentElement.lang = nextLanguage === 'ta' ? 'ta' : 'en';
  };

  const handleCreateStaff = async (staffAccount) => {
    const accountWithBusiness = {
      ...staffAccount,
      businessId,
      ownerName: currentUser.name,
      shopName: generatedWebsiteName || SHOP_TYPE_NAMES[websiteType] || 'Daily Harvest Grocery'
    };
    const response = await fetch(apiUrl(`/api/stores/${businessId}/staff`), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(accountWithBusiness)
    });
    if (!response.ok) return false;
    const data = await response.json();
    setStaffAccounts(prev => [...prev, data.account]);
    return true;
  };

  const handleRemoveStaff = staffEmail => {
    fetch(apiUrl(`/api/stores/${businessId}/staff/${encodeURIComponent(staffEmail)}`), { method: 'DELETE' }).catch(() => {});
    setStaffAccounts(prev => prev.filter(account => account.email !== staffEmail));
  };

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  if (publicBusinessId) {
    if (publicStoreError) return <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-center text-sm text-slate-600">{publicStoreError}</div>;
    if (!publicStore) return <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">Loading store...</div>;
    return <CustomerStorefront businessId={publicBusinessId} products={publicStore.products} storeName={publicStore.shopName} websiteConfig={publicStore.website} onPlaceOrder={handlePublicPlaceOrder} onBackToDashboard={() => { window.location.href = '/'; }} guestMode publicMode language={language} onLanguageChange={handleLanguageChange} theme={theme} onToggleTheme={toggleTheme} />;
  }

  if (!currentUser) {
    return <AuthScreen onAuthenticated={handleAuthenticated} language={language} onLanguageChange={handleLanguageChange} theme={theme} onToggleTheme={toggleTheme} />;
  }

  return (
    <div className="app-shell flex h-screen bg-slate-50 overflow-hidden font-sans">
      
      {/* Sidebar Navigation */}
      <aside className={`sidebar-shell hidden md:flex md:flex-col bg-slate-900 text-slate-300 border-r border-slate-800 ${sidebarCollapsed ? 'sidebar-collapsed md:w-[78px]' : 'md:w-64'}`}>
        
        {/* Logo / Brand header */}
        <div className="sidebar-brand flex h-16 items-center px-6 border-b border-slate-800 space-x-2.5">
          <div className="appcraft-mark portal-brand-mark relative flex h-9 w-9 items-center justify-center rounded-full text-white shadow-md">
            <Sparkles className="h-5 w-5 animate-pulse-slow" />
          </div>
          <div className="sidebar-brand-copy">
            <h1 className="font-extrabold text-sm text-white tracking-tight leading-none">Jen AI</h1>
            <span className="text-[10px] text-slate-500 font-semibold mt-0.5 block">Merchant Portal</span>
          </div>
          <button type="button" onClick={() => setSidebarCollapsed(value => !value)} className="sidebar-collapse-button ml-auto" title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="sidebar-nav flex-1 space-y-1.5 px-4 py-6">
          {role === 'owner' && <>
          <button
            onClick={() => setActiveView('dashboard')}
            className={`flex w-full items-center space-x-3 rounded-xl px-4 py-2.5 text-xs font-semibold tracking-wide transition-all ${
              activeView === 'dashboard' 
                ? 'bg-indigo-600 text-white shadow' 
                : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            <LayoutDashboard className="h-4.5 w-4.5" />
            <span className="sidebar-label">{t('dashboard')}</span>
          </button>

          <button
            onClick={() => setActiveView('photo-upload')}
            className={`flex w-full items-center space-x-3 rounded-xl px-4 py-2.5 text-xs font-semibold tracking-wide transition-all ${
              activeView === 'photo-upload' 
                ? 'bg-indigo-600 text-white shadow' 
                : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            <UploadCloud className="h-4.5 w-4.5" />
            <span className="sidebar-label">{t('photoApp')}</span>
          </button>

          <button
            onClick={() => setActiveView('customer-store')}
            className={`flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-xs font-semibold tracking-wide transition-all ${
              activeView === 'customer-store' 
                ? 'bg-indigo-600 text-white shadow' 
                : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center space-x-3">
              <ShoppingBag className="h-4.5 w-4.5" />
              <span className="sidebar-label">{t('storefront')}</span>
            </div>
            <span className="h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-emerald-950"></span>
          </button>

          <button
            onClick={() => setActiveView('website-builder')}
            className={`flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-xs font-semibold tracking-wide transition-all ${
              activeView === 'website-builder' 
                ? 'bg-indigo-600 text-white shadow' 
                : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center space-x-3">
              <Globe className="h-4.5 w-4.5" />
              <span className="sidebar-label">{t('website')}</span>
            </div>
            {hasGeneratedWebsite && (
              <span className="h-2 w-2 rounded-full bg-indigo-500 ring-2 ring-indigo-950"></span>
            )}
          </button>

          <button
            onClick={() => setActiveView('qr-code')}
            className={`flex w-full items-center space-x-3 rounded-xl px-4 py-2.5 text-xs font-semibold tracking-wide transition-all ${
              activeView === 'qr-code'
                ? 'bg-indigo-600 text-white shadow'
                : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            <QrCode className="h-4.5 w-4.5" />
            <span className="sidebar-label">{language === 'ta' ? 'QR Code உருவாக்கி' : 'QR Code Generator'}</span>
          </button>

          <button
            onClick={() => setActiveView('sales-insights')}
            className={`flex w-full items-center space-x-3 rounded-xl px-4 py-2.5 text-xs font-semibold tracking-wide transition-all ${
              activeView === 'sales-insights'
                ? 'bg-indigo-600 text-white shadow'
                : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            <BarChart3 className="h-4.5 w-4.5" />
            <span className="sidebar-label">{t('sales')}</span>
          </button>

          <button
            onClick={() => document.querySelector('.voice-assistant-trigger')?.click()}
            className="sidebar-ai-item flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-xs font-semibold tracking-wide transition-all"
          >
            <div className="flex items-center space-x-3"><span className="sidebar-ai-orb"><Sparkles className="h-3.5 w-3.5" /></span><span className="sidebar-label">AI Mentor</span></div>
            <span className="sidebar-ai-badge">AI</span>
          </button>

          <button
            onClick={() => setActiveView('staff-orders')}
            className="flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-xs font-semibold tracking-wide transition-all"
          >
            <div className="flex items-center space-x-3"><Bell className="h-4.5 w-4.5" /><span className="sidebar-label">Notifications</span></div>
            {newOrderNotification && <span className="sidebar-notification-badge">1</span>}
          </button>

          {role === 'owner' && <button
            onClick={() => setActiveView('staff-management')}
            className={`flex w-full items-center space-x-3 rounded-xl px-4 py-2.5 text-xs font-semibold tracking-wide transition-all ${activeView === 'staff-management' ? 'bg-indigo-600 text-white shadow' : 'hover:bg-slate-800 hover:text-white'}`}
          >
            <UserCog className="h-4.5 w-4.5" />
            <span className="sidebar-label">{t('staffManagement')}</span>
          </button>}

          </>}

          {role === 'staff' && <button
            onClick={() => setActiveView('staff-orders')}
            className={`flex w-full items-center space-x-3 rounded-xl px-4 py-2.5 text-xs font-semibold tracking-wide transition-all ${activeView === 'staff-orders' ? 'bg-indigo-600 text-white shadow' : 'hover:bg-slate-800 hover:text-white'}`}
          >
            <UserCog className="h-4.5 w-4.5" />
            <span className="sidebar-label">Staff Sales Dashboard</span>
          </button>}

          {role === 'customer' && (
            <div className="rounded-xl border border-emerald-800/60 bg-emerald-950/30 p-3 text-[10px] leading-relaxed text-emerald-200">
              <UserRound className="mb-2 h-4 w-4" />
              {language === 'ta' ? 'விருந்தினர் அணுகல்: வணிக QR-ஐ ஸ்கேன் செய்து, மெனுவைப் பார்த்து, ஆர்டர் செய்து, கடையில் பணம் செலுத்தலாம்.' : 'Guest access: scan the business QR, browse the menu, place an order, and pay cash at the business.'}
            </div>
          )}
        </nav>

        {/* Sidebar Footer info */}
        <div className="sidebar-profile-wrap p-3 border-t border-slate-800">
          <div className="sidebar-profile">
            <div className="sidebar-profile-avatar"><UserRound className="h-4 w-4" /></div>
            <div className="sidebar-profile-copy min-w-0"><p className="truncate text-[10px] font-bold text-white">{currentUser.name}</p><p className="truncate text-[9px] text-slate-400">{role === 'owner' ? 'Small Business Owner' : 'Staff member'}</p></div>
            <Settings className="sidebar-profile-settings h-3.5 w-3.5 text-slate-500" />
          </div>
          <button onClick={handleSignOut} className="sidebar-signout mt-2 w-full text-left text-[10px] text-indigo-300 hover:text-white">{t('signOut')}</button>
        </div>
      </aside>

      {/* Main Content Body */}
      <div className="flex-1 flex flex-col overflow-hidden">
        
        {/* Top Header navbar */}
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6 shadow-sm">
          <div className="flex items-center space-x-3">
            <span className="md:hidden flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold">J</span>
            <div className="flex items-center space-x-2 text-xs text-slate-400 font-semibold">
              <span className="text-slate-800">{language === 'ta' ? 'கடை' : 'Shop'}: {generatedWebsiteName || SHOP_TYPE_NAMES[websiteType] || 'Daily Harvest Grocery'}</span>
              <span className="h-3 w-px bg-slate-200"></span>
              <span className="text-indigo-600 font-bold">{language === 'ta' ? 'செயலில் உள்ளது' : 'Active Station'}</span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={() => handleLanguageChange('en')}
              className={`rounded-l-xl border px-2.5 py-2 text-xs font-bold transition-colors ${language === 'en' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-500 hover:text-indigo-600'}`}
              aria-pressed={language === 'en'}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => handleLanguageChange('ta')}
              className={`-ml-px rounded-r-xl border px-2.5 py-2 text-xs font-bold transition-colors ${language === 'ta' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-500 hover:text-indigo-600'}`}
              aria-pressed={language === 'ta'}
            >
              தமிழ்
            </button>
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            {role === 'owner' && <button 
              onClick={() => setActiveView('website-builder')}
              className="text-xs bg-slate-50 border border-slate-200 hover:bg-slate-100 font-bold text-slate-700 px-3.5 py-2 rounded-xl transition-all shadow-sm flex items-center space-x-1"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{t('launchWebsite')}</span>
            </button>}
            <div className="hidden items-center gap-2 text-right sm:flex">
              <div>
                <p className="text-[10px] font-bold text-slate-700">{currentUser.name}</p>
                <p className="text-[9px] text-slate-400">AppCraft {role === 'owner' ? t('appCraftOwner') : t('appCraftStaff')}</p>
              </div>
              <button onClick={handleSignOut} title="Sign out of AppCraft" className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Content Pane */}
        <main key={activeView} className="app-content flex-1 overflow-y-auto p-6 route-transition">
          {activeView === 'dashboard' && role === 'owner' && (
            <Dashboard 
              stats={{ ...stats, ...getBusinessAnalytics(orders) }}
              orders={orders}
              staff={staffAccounts}
              products={products}
              onTriggerUpload={() => setActiveView('photo-upload')}
              onOpenStorefront={() => setActiveView('customer-store')}
              onOpenSalesInsights={() => setActiveView('sales-insights')}
              onOpenOrders={() => setActiveView('staff-orders')}
              onOpenProducts={() => setActiveView('products')}
              onOpenCustomers={() => setActiveView('customers')}
              onTriggerWebsite={handleTriggerWebsite}
              hasGeneratedApp={hasGeneratedApp}
              hasGeneratedWebsite={hasGeneratedWebsite}
              onOpenWebsitePreview={() => setActiveView('website-builder')}
              generatedWebsiteName={generatedWebsiteName}
              language={language}
            />
          )}

          {activeView === 'photo-upload' && role === 'owner' && (
            <MenuAppGenerator 
              onSaveProducts={handleSaveProducts}
              onLaunchApp={handleLaunchApp}
              onGenerateWebsite={handleGenerateWebsite}
              setActiveView={setActiveView}
              language={language}
            />
          )}

          {activeView === 'products' && role === 'owner' && (
            <ProductCatalog
              products={products}
              onSaveProducts={handleSaveProducts}
              onBackToDashboard={() => setActiveView('dashboard')}
              language={language}
            />
          )}

          {activeView === 'customers' && role === 'owner' && (
            <CustomerDirectory
              businessId={businessId}
              onBackToDashboard={() => setActiveView('dashboard')}
              language={language}
            />
          )}

          {(activeView === 'customer-store' || role === 'customer') && (
            <CustomerStorefront 
              businessId={businessId}
              products={products}
              storeName={generatedWebsiteName || SHOP_TYPE_NAMES[websiteType] || 'Daily Harvest Grocery'}
              websiteConfig={websiteConfig}
              onPlaceOrder={handlePlaceOrder}
              onBackToDashboard={() => { setActiveView('dashboard'); }}
              guestMode={role === 'customer'}
              language={language}
              onLanguageChange={handleLanguageChange}
              theme={theme}
              onToggleTheme={toggleTheme}
            />
          )}

          {activeView === 'staff-orders' && role !== 'customer' && (
            <StaffOrders
              orders={orders}
              onUpdateOrder={handleUpdateOrder}
              onBackToDashboard={() => setActiveView('dashboard')}
              businessId={businessId}
              staffUser={currentUser}
              ownerName={currentUser.ownerName || (businessId === 'demo-business' ? 'Business Owner' : 'Business Owner')}
              shopName={currentUser.shopName || generatedWebsiteName || SHOP_TYPE_NAMES[websiteType] || 'Daily Harvest Grocery'}
              newOrderNotification={newOrderNotification}
              onDismissNotification={() => setNewOrderNotification(null)}
              language={language}
            />
          )}

          {activeView === 'staff-management' && role === 'owner' && (
            <StaffManagement
              onCreateStaff={handleCreateStaff}
              onRemoveStaff={handleRemoveStaff}
              staff={staffAccounts}
              onBackToDashboard={() => setActiveView('dashboard')}
              orders={orders}
              ownerName={currentUser.name}
              shopName={generatedWebsiteName || SHOP_TYPE_NAMES[websiteType] || 'Daily Harvest Grocery'}
              language={language}
            />
          )}

          {activeView === 'website-builder' && role === 'owner' && (
            <WebsiteBuilder 
              initialType={websiteType}
              initialStoreName={generatedWebsiteName}
              products={products}
              initialFeatures={websiteFeatures}
              websiteConfig={websiteConfig}
              onSaveProducts={handleSaveProducts}
              onSaveWebsite={handleSaveWebsite}
              onBackToDashboard={() => setActiveView('dashboard')}
              businessId={businessId}
              language={language}
            />
          )}

          {activeView === 'qr-code' && role === 'owner' && (
            <QRCodeModule
              businessId={businessId}
              storeName={generatedWebsiteName || SHOP_TYPE_NAMES[websiteType] || 'Daily Harvest Grocery'}
              onBackToDashboard={() => setActiveView('dashboard')}
              language={language}
            />
          )}

          {activeView === 'sales-insights' && role === 'owner' && (
            <SalesInsights
              products={products}
              orders={orders}
              onBackToDashboard={() => setActiveView('dashboard')}
              language={language}
            />
          )}
        </main>
      </div>

      {/* Floating Chatbot Assistant Jen - Always mounted so she maintains conversation and handles commands */}
      <ChatbotJen 
        onTriggerWebsite={handleTriggerWebsite}
        onTriggerPhotoUpload={() => setActiveView('photo-upload')}
        merchantStats={{ ...stats, ...getBusinessAnalytics(orders) }}
        hasGeneratedApp={hasGeneratedApp}
        activeView={activeView}
        setActiveView={setActiveView}
        language={language}
      />

    </div>
  );
}
