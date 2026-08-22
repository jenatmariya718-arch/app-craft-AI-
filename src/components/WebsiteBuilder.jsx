import React, { useState } from 'react';
import { formatINR } from '../utils/currency';
import { translate } from '../i18n';
import { 
  Palette, 
  Type, 
  Layout, 
  Smartphone, 
  Monitor, 
  Globe, 
  ArrowLeft, 
  Save, 
  Sparkles, 
  ShoppingBag,
  ExternalLink,
  Wrench,
  MessageSquare,
  Clock,
  QrCode,
  Check,
  Copy,
  Link2,
  Plus,
  Trash2
} from 'lucide-react';

const COLOR_THEMES = [
  { name: 'Indigo Dream', bg: 'from-indigo-600 to-indigo-800', text: 'text-indigo-600', hoverBg: 'hover:bg-indigo-700', activeBg: 'bg-indigo-600', badgeBg: 'bg-indigo-50 border-indigo-100 text-indigo-700' },
  { name: 'Emerald Forest', bg: 'from-emerald-600 to-emerald-800', text: 'text-emerald-600', hoverBg: 'hover:bg-emerald-700', activeBg: 'bg-emerald-600', badgeBg: 'bg-emerald-50 border-emerald-100 text-emerald-700' },
  { name: 'Sunset Rose', bg: 'from-rose-500 to-rose-700', text: 'text-rose-600', hoverBg: 'hover:bg-rose-600', activeBg: 'bg-rose-500', badgeBg: 'bg-rose-50 border-rose-100 text-rose-700' },
  { name: 'Amber Glow', bg: 'from-amber-500 to-amber-700', text: 'text-amber-600', hoverBg: 'hover:bg-amber-600', activeBg: 'bg-amber-500', badgeBg: 'bg-amber-50 border-amber-100 text-amber-700' },
  { name: 'Classic Slate', bg: 'from-slate-700 to-slate-900', text: 'text-slate-700', hoverBg: 'hover:bg-slate-800', activeBg: 'bg-slate-700', badgeBg: 'bg-slate-50 border-slate-100 text-slate-700' },
  { name: 'Purple Luxe', bg: 'from-purple-600 to-purple-900', text: 'text-purple-600', hoverBg: 'hover:bg-purple-700', activeBg: 'bg-purple-600', badgeBg: 'bg-purple-50 border-purple-100 text-purple-700' },
  { name: 'Teal Ocean', bg: 'from-teal-500 to-teal-800', text: 'text-teal-600', hoverBg: 'hover:bg-teal-600', activeBg: 'bg-teal-500', badgeBg: 'bg-teal-50 border-teal-100 text-teal-700' },
  { name: 'Orange Zest', bg: 'from-orange-500 to-orange-700', text: 'text-orange-600', hoverBg: 'hover:bg-orange-600', activeBg: 'bg-orange-500', badgeBg: 'bg-orange-50 border-orange-100 text-orange-700' },
  { name: 'Cobalt Pulse', bg: 'from-cyan-500 to-blue-700', text: 'text-blue-600', hoverBg: 'hover:bg-blue-700', activeBg: 'bg-blue-600', badgeBg: 'bg-blue-50 border-blue-100 text-blue-700' },
  { name: 'Berry Pop', bg: 'from-fuchsia-500 to-pink-700', text: 'text-fuchsia-600', hoverBg: 'hover:bg-fuchsia-700', activeBg: 'bg-fuchsia-600', badgeBg: 'bg-fuchsia-50 border-fuchsia-100 text-fuchsia-700' },
  { name: 'Citrus Leaf', bg: 'from-lime-500 to-green-700', text: 'text-green-600', hoverBg: 'hover:bg-green-700', activeBg: 'bg-green-600', badgeBg: 'bg-green-50 border-green-100 text-green-700' },
  { name: 'Ocean Mist', bg: 'from-sky-400 to-cyan-700', text: 'text-cyan-600', hoverBg: 'hover:bg-cyan-700', activeBg: 'bg-cyan-600', badgeBg: 'bg-cyan-50 border-cyan-100 text-cyan-700' },
];

// Comprehensive shop configuration for 15+ business types
const SHOP_CONFIGS = {
  grocery:     { name: 'Daily Harvest Grocery',     hero: 'Fresh groceries delivered fast',            heroSub: 'Premium local produce and everyday essentials at your doorstep.',     theme: 0 },
  bakery:      { name: 'The Sweet Oven Bakery',      hero: 'Freshly baked happiness daily',             heroSub: 'Artisan breads, pastries, and custom cakes made with love every morning.', theme: 3 },
  cafe:        { name: 'Aroma Coffee & Brews',       hero: 'Rich aromas, warm feelings',               heroSub: 'Specialty coffees, teas, and snacks in a cozy welcoming space.',          theme: 7 },
  clothing:    { name: 'Urban Thread Boutique',      hero: 'Elevate your daily style',                 heroSub: 'Curated fashion collections that blend comfort with modern trends.',      theme: 2 },
  restaurant:  { name: 'Spice Garden Restaurant',   hero: 'Every bite tells a story',                 heroSub: 'Authentic flavors crafted from family recipes passed down for generations.', theme: 7 },
  pharmacy:    { name: 'MedCare Pharmacy',           hero: 'Your health, our priority',                heroSub: 'Trusted medicines, health products, and expert pharmacist guidance.',     theme: 1 },
  electronics: { name: 'TechZone Electronics',       hero: 'Power up your world',                      heroSub: 'Latest gadgets, smartphones, and accessories at competitive prices.',    theme: 0 },
  bookstore:   { name: 'PageTurner Bookstore',       hero: 'Where stories come alive',                 heroSub: 'Thousands of titles across every genre for readers of all ages.',        theme: 4 },
  hardware:    { name: 'BuildRight Hardware',        hero: 'Build it right, build it strong',         heroSub: 'Professional tools, materials, and expert advice for every project.',   theme: 4 },
  jewelry:     { name: 'Radiance Jewelry Studio',   hero: 'Adorn yourself in brilliance',             heroSub: 'Exquisite handcrafted jewelry, gold, and diamond collections.',          theme: 5 },
  salon:       { name: 'Glamour Beauty Salon',       hero: 'Your best look starts here',              heroSub: 'Expert hair, skin, and beauty treatments in a relaxing luxury setting.', theme: 2 },
  florist:     { name: 'Bloom & Petal Florist',      hero: 'Flowers that speak the heart',            heroSub: 'Fresh seasonal blooms and bespoke arrangements for every occasion.',    theme: 1 },
  petshop:     { name: 'Happy Paws Pet Shop',        hero: 'Because your pets deserve the best',      heroSub: 'Premium pet food, accessories, and grooming essentials for your furry family.', theme: 7 },
  toystore:    { name: 'WonderPlay Toy Store',       hero: 'Ignite imagination every day',            heroSub: 'Fun, educational, and creative toys for children of all ages.',         theme: 3 },
  furniture:   { name: 'CraftHaven Furniture',       hero: 'Transform your living space',             heroSub: 'Handcrafted furniture and home décor that blends style with durability.', theme: 4 },
  sports:      { name: 'ActiveZone Sports Store',    hero: 'Gear up for greatness',                   heroSub: 'Top-quality sports equipment, fitness gear, and activewear.',           theme: 1 },
};

const getShopConfig = (type) => SHOP_CONFIGS[type] || SHOP_CONFIGS.grocery;

const TEMPLATE_PRESETS = [
  { name: 'Fresh Market', type: 'grocery', description: 'Bright catalog layout for shops and daily essentials.' },
  { name: 'Warm Bistro', type: 'restaurant', description: 'Rich editorial layout for menus, cafes, and restaurants.' },
  { name: 'Studio Showcase', type: 'clothing', description: 'Image-led layout for fashion, jewelry, and creative brands.' },
  { name: 'Clean Service', type: 'pharmacy', description: 'Clear, trust-focused layout for services and specialist stores.' }
];

export default function WebsiteBuilder({ 
  initialType, 
  initialStoreName,
  products, 
  initialFeatures,
  websiteConfig,
  onSaveProducts,
  onSaveWebsite, 
  onBackToDashboard,
  businessId,
  language = 'en'
}) {
  const t = key => translate(language, key);
  const shopConfig = getShopConfig(initialType);

  const [storeName, setStoreName] = useState(initialStoreName || shopConfig.name);
  const [heroTitle, setHeroTitle] = useState(shopConfig.hero);
  const [heroSubtitle, setHeroSubtitle] = useState(shopConfig.heroSub);
  const [storyTitle, setStoryTitle] = useState('Made for the way you shop today');
  const [storyText, setStoryText] = useState('Thoughtfully selected products, friendly service, and a simple way to order whenever you need us. Discover something special and make your next visit one to remember.');
  const [ctaTitle, setCtaTitle] = useState('Ready to discover your new favourites?');
  const [ctaText, setCtaText] = useState('Explore the store, find what feels right, and let us make your day a little easier.');
  const [benefits, setBenefits] = useState(['Freshly selected', 'Fast and friendly', 'Made for you']);
  const [selectedTheme, setSelectedTheme] = useState(COLOR_THEMES[shopConfig.theme]);
  const [previewDevice, setPreviewDevice] = useState('desktop'); // 'desktop' or 'mobile'
  const [activeTab, setActiveTab] = useState('design'); // 'design', 'content', 'pages'
  const [editableProducts, setEditableProducts] = useState(products);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [themeAnimation, setThemeAnimation] = useState('');

  const selectTheme = theme => {
    setSelectedTheme(theme);
    onSaveWebsite({ ...getWebsiteConfig(), selectedTheme: theme });
    setThemeAnimation('animate-theme-switch');
    window.setTimeout(() => setThemeAnimation(''), 450);
  };

  React.useEffect(() => {
    if (!websiteConfig) return;
    setStoreName(websiteConfig.storeName || storeName);
    setHeroTitle(websiteConfig.heroTitle || heroTitle);
    setHeroSubtitle(websiteConfig.heroSubtitle || heroSubtitle);
    setStoryTitle(websiteConfig.storyTitle || storyTitle);
    setStoryText(websiteConfig.storyText || storyText);
    setCtaTitle(websiteConfig.ctaTitle || ctaTitle);
    setCtaText(websiteConfig.ctaText || ctaText);
    setBenefits(websiteConfig.benefits || benefits);
    setSelectedTheme(websiteConfig.selectedTheme || selectedTheme);
    setFeatures(websiteConfig.features || features);
    setPromoText(websiteConfig.promoText || promoText);
    setStoreHours(websiteConfig.storeHours || storeHours);
    setStoreAddress(websiteConfig.storeAddress || storeAddress);
    setStorePhone(websiteConfig.storePhone || storePhone);
    setNewsletterText(websiteConfig.newsletterText || newsletterText);
    setTestimonialText(websiteConfig.testimonialText || testimonialText);
  }, [websiteConfig]);

  React.useEffect(() => {
    setEditableProducts(products);
  }, [products]);

  // Extra Features States
  const [features, setFeatures] = useState(initialFeatures || {
    promoBanner: false,
    testimonials: false,
    newsletter: false,
    businessHours: false,
    liveChat: false
  });

  const [promoText, setPromoText] = useState('🎉 Grand Opening: Use code WELCOME20 for 20% off your first order!');
  const [storeHours, setStoreHours] = useState('Monday - Sunday: 8:00 AM - 9:00 PM');
  const [storeAddress, setStoreAddress] = useState('123 Market Road, Your City');
  const [storePhone, setStorePhone] = useState('+91 98765 43210');
  const [newsletterText, setNewsletterText] = useState('Get new arrivals, restock alerts, and special offers in your inbox.');
  const [testimonialText, setTestimonialText] = useState('Fresh products, quick service, and a lovely shopping experience.');
  const [copiedLink, setCopiedLink] = useState(false);
  
  // Newsletter signup state in preview
  const [emailInput, setEmailInput] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  // Live chat state inside preview
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    { sender: 'bot', text: 'Hi there! Welcome to our store. How can we help you today?' }
  ]);
  const [chatInput, setChatInput] = useState('');

  const handleProductChange = (index, field, value) => {
    const nextProducts = editableProducts.map((product, productIndex) => (
      productIndex === index
        ? { ...product, [field]: field === 'price' || field === 'stock' ? Number(value) || 0 : value }
        : product
    ));
    setEditableProducts(nextProducts);
    onSaveProducts(nextProducts);
  };

  const handleAddProduct = () => {
    const nextProducts = [...editableProducts, {
      id: `website-product-${Date.now()}`,
      name: language === 'ta' ? 'புதிய பொருள்' : 'New Product',
      category: language === 'ta' ? 'பொது' : 'General',
      price: 0,
      stock: 0
    }];
    setEditableProducts(nextProducts);
    onSaveProducts(nextProducts);
  };

  const handleDeleteProduct = index => {
    const nextProducts = editableProducts.filter((_, productIndex) => productIndex !== index);
    setEditableProducts(nextProducts);
    onSaveProducts(nextProducts);
  };

  const storefrontSlug = storeName.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'my-store';
  const publicAppUrl = import.meta.env.VITE_PUBLIC_APP_URL || window.location.origin;
  const storefrontUrl = `${publicAppUrl.replace(/\/$/, '')}/store/${businessId}`;
  const getWebsiteConfig = () => ({
    storeName,
    heroTitle,
    heroSubtitle,
    storyTitle,
    storyText,
    ctaTitle,
    ctaText,
    benefits,
    selectedTheme,
    features,
    promoText,
    storeHours,
    storeAddress,
    storePhone,
    newsletterText,
    testimonialText
  });
  const handleCopyLink = async () => {
    onSaveWebsite(getWebsiteConfig());
    await navigator.clipboard?.writeText(storefrontUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1600);
  };

  const applyTemplate = (template) => {
    const templateConfig = getShopConfig(template.type);
    setStoreName(templateConfig.name);
    setHeroTitle(templateConfig.hero);
    setHeroSubtitle(templateConfig.heroSub);
    setStoryTitle(template.type === 'restaurant' ? 'Flavours worth coming back for' : 'Made for the way you shop today');
    setCtaTitle(template.type === 'clothing' ? 'Find your next signature look' : 'Ready to discover your new favourites?');
    selectTheme(COLOR_THEMES[templateConfig.theme]);
  };

  const getTestimonials = () => {
    const testimonialMap = {
      bakery:      [{ name: 'Sarah Miller',   text: 'The croissants are butter-rich, flaky and absolutely heavenly! Best in town.',                  rating: 5 },
                   { name: 'Michael Chen',   text: 'Stunning custom birthday cake. It tasted as good as it looked! Everyone loved it.',            rating: 5 }],
      cafe:        [{ name: 'Emma Watson',    text: 'Vanilla latte is delicious. A wonderful atmosphere to study or catch up with friends.',          rating: 5 },
                   { name: 'Robert Downey',  text: 'Excellent cold brew and really friendly staff. This is my new daily morning spot.',              rating: 5 }],
      clothing:    [{ name: 'Jessica Alba',   text: 'Absolutely love the quality of their sweaters! Fits perfectly and looks so chic.',              rating: 5 },
                   { name: 'Daniel Craig',   text: 'Great customer service and speedy delivery. Highly recommend their linen shirts.',              rating: 5 }],
      restaurant:  [{ name: 'Priya Sharma',   text: 'The butter chicken is out of this world! Rich, creamy, and full of authentic flavor.',          rating: 5 },
                   { name: 'Tom Hanks',      text: 'Generous portions, great prices, and the best naan I have ever had. Highly recommended!',      rating: 5 }],
      pharmacy:    [{ name: 'Dr. Anita Roy',  text: 'Always stocked with the medicines I need. The pharmacist is knowledgeable and very helpful.',  rating: 5 },
                   { name: 'James Brown',    text: 'Fast service and great advice on supplements. My go-to pharmacy for the whole family.',          rating: 5 }],
      electronics: [{ name: 'Ravi Kumar',     text: 'Got my laptop repaired and it works like new! Great prices and very honest technicians.',      rating: 5 },
                   { name: 'Lisa Monroe',    text: 'Huge selection of accessories. Found exactly what I needed at a much better price than online!', rating: 5 }],
      bookstore:   [{ name: 'Maya Angelou',   text: 'A treasure trove of books! The staff recommendations are always spot-on. Pure heaven for readers.', rating: 5 },
                   { name: 'Chris Martin',   text: 'Love the cozy atmosphere and the rare finds. Bought three books I could not put down!',        rating: 5 }],
      hardware:    [{ name: 'Bob the Builder', text: 'Everything I needed for my renovation in one place. Great quality tools at fair prices.',      rating: 5 },
                   { name: 'Sandra Lee',     text: 'The staff helped me pick the right paint and supplies. My room looks amazing now!',              rating: 5 }],
      jewelry:     [{ name: 'Aisha Patel',    text: 'Got my engagement ring here. The craftsmanship is exquisite and the staff made it so special.', rating: 5 },
                   { name: 'Mark Twain',     text: "Beautiful gold necklace for my wife's anniversary. She absolutely loves it. Perfect quality!",   rating: 5 }],
      salon:       [{ name: 'Maria Garcia',   text: 'Best haircut I have had in years! The stylist really listened and gave me exactly what I wanted.', rating: 5 },
                   { name: 'Linda Evans',    text: 'Amazing facial treatment. My skin has never felt so fresh and glowing. Will come back every month!', rating: 5 }],
      florist:     [{ name: 'Sophie Turner',  text: 'The wedding bouquet was absolutely stunning. They brought my vision to life perfectly!',        rating: 5 },
                   { name: 'Jack Nicholson', text: 'Sent flowers to my mom for her birthday. She called in tears — they were so beautiful!',         rating: 5 }],
      petshop:     [{ name: 'Lucy Barker',    text: 'My golden retriever loves the premium food from here. Coat is so shiny now. Great quality!',   rating: 5 },
                   { name: 'Mike Tyson',     text: 'Best selection of cat toys and accessories. My cats are obsessed! Staff is super friendly too.', rating: 5 }],
      toystore:    [{ name: 'Amy Sanders',    text: 'My kids spent hours playing with the educational toys from here. Best birthday gifts ever!',    rating: 5 },
                   { name: 'Peter Parker',   text: 'Great variety and the staff helped me choose age-appropriate toys. Kids are thrilled!',           rating: 5 }],
      furniture:   [{ name: 'Olivia Stone',   text: 'The sofa I bought is both stunning and incredibly comfortable. Top-notch craftsmanship!',       rating: 5 },
                   { name: 'Derek Walsh',    text: 'Transformed my bedroom with their furniture. Quality is outstanding and delivery was seamless.', rating: 5 }],
      sports:      [{ name: 'Usain Bolt',     text: 'Got my running shoes and gear here. The staff is very knowledgeable about what works best.',    rating: 5 },
                   { name: 'Serena Joy',     text: 'Perfect selection of yoga mats and fitness equipment. Great prices and super fast service!',     rating: 5 }],
      grocery:     [{ name: 'Marcus Aurelius', text: 'Always fresh, locally sourced organic produce. Delivery is incredibly fast!',                  rating: 5 },
                   { name: 'Selena Gomez',   text: 'The milk and freshly baked bread are top tier. Super convenient grocery shop.',                  rating: 5 }],
    };
    return testimonialMap[initialType] || testimonialMap.grocery;
  };


  const handlePublish = () => {
    setIsPublishing(true);
    setTimeout(() => {
      setIsPublishing(false);
      setIsPublished(true);
      onSaveWebsite(getWebsiteConfig());
    }, 1500);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] border border-slate-200 rounded-2xl bg-slate-50 overflow-hidden shadow-sm">
      
      {/* Builder Top Bar */}
      <div className="bg-white border-b border-slate-250 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button 
            onClick={onBackToDashboard}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-750 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-sm font-bold text-slate-800 flex items-center">
              <span>AI Website Builder</span>
              <span className="ml-2 inline-flex items-center space-x-0.5 rounded-full bg-indigo-50 px-2 py-0.5 text-[9px] font-bold text-indigo-750 border border-indigo-100">
                <Sparkles className="h-2.5 w-2.5 text-indigo-550" />
                <span>Jen Generated</span>
              </span>
            </h1>
            <p className="text-[10px] text-slate-400">{t('customizePublish')}</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {/* Device Toggles */}
          <div className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200">
            <button 
              onClick={() => setPreviewDevice('desktop')}
              className={`p-1.5 rounded-md ${previewDevice === 'desktop' ? 'bg-white shadow-xs text-indigo-600' : 'text-slate-405 hover:text-slate-600'}`}
            >
              <Monitor className="h-4 w-4" />
            </button>
            <button 
              onClick={() => setPreviewDevice('mobile')}
              className={`p-1.5 rounded-md ${previewDevice === 'mobile' ? 'bg-white shadow-xs text-indigo-600' : 'text-slate-405 hover:text-slate-600'}`}
            >
              <Smartphone className="h-4 w-4" />
            </button>
          </div>

          <button
            onClick={handlePublish}
            disabled={isPublishing}
            className="flex items-center space-x-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-bold shadow-sm transition-all disabled:opacity-50"
          >
            {isPublishing ? (
              <>
                <Globe className="h-4 w-4 animate-spin" />
                <span>Publishing...</span>
              </>
            ) : isPublished ? (
              <>
                <Globe className="h-4 w-4" />
                <span>Live & Published!</span>
              </>
            ) : (
              <>
                <Globe className="h-4 w-4" />
                <span>{t('publishStorefront')}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Builder layout split */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Editor Sidebar (Left Panel) */}
        <div className="w-80 border-r border-slate-200 bg-white flex flex-col justify-between">
          
          <div className="flex-1 overflow-y-auto">
            {/* Sidebar Navigation */}
            <div className="flex border-b border-slate-100 text-xs font-semibold">
              <button 
                onClick={() => setActiveTab('design')}
                className={`flex-1 py-3 text-center border-b-2 transition-colors ${activeTab === 'design' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                <Palette className="h-4 w-4 mx-auto mb-1" />
                Theme & Design
              </button>
              <button 
                onClick={() => setActiveTab('content')}
                className={`flex-1 py-3 text-center border-b-2 transition-colors ${activeTab === 'content' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                <Type className="h-4 w-4 mx-auto mb-1" />
                Text Content
              </button>
              <button 
                onClick={() => setActiveTab('features')}
                className={`flex-1 py-3 text-center border-b-2 transition-colors ${activeTab === 'features' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                <Wrench className="h-4 w-4 mx-auto mb-1" />
                Extra Features
              </button>
              <button 
                onClick={() => setActiveTab('products')}
                className={`flex-1 py-3 text-center border-b-2 transition-colors ${activeTab === 'products' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                <ShoppingBag className="h-4 w-4 mx-auto mb-1" />
                {t('products')}
              </button>
            </div>

            <div className="p-4 space-y-5">
              {/* Design Settings */}
              {activeTab === 'design' && (
                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('storeTemplates')}</label>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {TEMPLATE_PRESETS.map((template) => (
                        <button
                          key={template.name}
                          onClick={() => applyTemplate(template)}
                          className="border border-slate-200 rounded-xl p-2.5 text-left hover:border-indigo-400 hover:bg-indigo-50/30 transition-colors"
                        >
                          <span className="block text-xs font-bold text-slate-700">{template.name}</span>
                          <span className="block text-[9px] leading-tight text-slate-400 mt-1">{template.description}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('colorThemes')}</label>
                    <div className="grid grid-cols-1 gap-2 mt-2">
                      {COLOR_THEMES.map((theme) => (
                        <button
                          key={theme.name}
                          onClick={() => selectTheme(theme)}
                          className={`flex items-center justify-between border rounded-xl p-2.5 text-left transition-all ${
                            selectedTheme.name === theme.name 
                              ? 'border-indigo-600 ring-1 ring-indigo-600 bg-indigo-50/20 scale-[1.01]' 
                              : 'border-slate-200 hover:border-slate-300 hover:-translate-y-0.5'
                          }`}
                        >
                          <div className="flex items-center space-x-2.5">
                            <span className={`h-4.5 w-4.5 rounded-full bg-gradient-to-r ${theme.bg} border shadow-xs transition-transform duration-300 ${selectedTheme.name === theme.name ? 'scale-125' : ''}`}></span>
                            <span className="text-xs font-semibold text-slate-700">{theme.name}</span>
                          </div>
                          {selectedTheme.name === theme.name && <span className="h-2 w-2 rounded-full bg-indigo-600 animate-pulse"></span>}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Content Settings */}
              {activeTab === 'content' && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Shop Name</label>
                    <input
                      type="text"
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Hero Main Heading</label>
                    <input
                      type="text"
                      value={heroTitle}
                      onChange={(e) => setHeroTitle(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Hero Subtitle Text</label>
                    <textarea
                      rows={3}
                      value={heroSubtitle}
                      onChange={(e) => setHeroSubtitle(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 resize-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Story Heading</label>
                    <input type="text" value={storyTitle} onChange={(e) => setStoryTitle(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500" />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Story Text</label>
                    <textarea rows={4} value={storyText} onChange={(e) => setStoryText(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 resize-none" />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Customer Benefits</label>
                    {benefits.map((benefit, index) => (
                      <input key={index} type="text" value={benefit} onChange={(e) => setBenefits(prev => prev.map((item, itemIndex) => itemIndex === index ? e.target.value : item))} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500" />
                    ))}
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Call To Action Heading</label>
                    <input type="text" value={ctaTitle} onChange={(e) => setCtaTitle(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500" />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Call To Action Text</label>
                    <textarea rows={2} value={ctaText} onChange={(e) => setCtaText(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 resize-none" />
                  </div>
                </div>
              )}

              {/* Extra Features Settings */}
              {activeTab === 'features' && (
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-2">
                    <h3 className="text-xs font-bold text-slate-750 uppercase">Add Extra Features</h3>
                    <p className="text-[10px] text-slate-400">Enhance your generated website with interactive sections.</p>
                  </div>

                  {/* Feature 1: Promo Banner */}
                  <div className="space-y-2">
                    <label className="flex items-start space-x-3 cursor-pointer p-1">
                      <input 
                        type="checkbox" 
                        checked={features.promoBanner} 
                        onChange={(e) => setFeatures(prev => ({ ...prev, promoBanner: e.target.checked }))}
                        className="mt-0.5 rounded text-indigo-650 focus:ring-indigo-500 h-4 w-4 border-slate-300"
                      />
                      <div>
                        <span className="text-xs font-semibold text-slate-750">Promo Announcement Banner</span>
                        <p className="text-[10px] text-slate-405">Displays a thin announcement banner above the header.</p>
                      </div>
                    </label>
                    {features.promoBanner && (
                      <input 
                        type="text" 
                        value={promoText} 
                        onChange={(e) => setPromoText(e.target.value)}
                        placeholder="Banner text..."
                        className="w-full border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-indigo-500"
                      />
                    )}
                  </div>

                  {/* Feature 2: Customer Testimonials */}
                  <div className="space-y-1">
                    <label className="flex items-start space-x-3 cursor-pointer p-1">
                      <input 
                        type="checkbox" 
                        checked={features.testimonials} 
                        onChange={(e) => setFeatures(prev => ({ ...prev, testimonials: e.target.checked }))}
                        className="mt-0.5 rounded text-indigo-650 focus:ring-indigo-500 h-4 w-4 border-slate-300"
                      />
                      <div>
                        <span className="text-xs font-semibold text-slate-750">Customer Testimonials</span>
                        <p className="text-[10px] text-slate-405">Adds a styled customer reviews grid section.</p>
                      </div>
                    </label>
                  </div>

                  {/* Feature 3: Business Hours */}
                  <div className="space-y-1">
                    <label className="flex items-start space-x-3 cursor-pointer p-1">
                      <input 
                        type="checkbox" 
                        checked={features.businessHours} 
                        onChange={(e) => setFeatures(prev => ({ ...prev, businessHours: e.target.checked }))}
                        className="mt-0.5 rounded text-indigo-650 focus:ring-indigo-500 h-4 w-4 border-slate-300"
                      />
                      <div>
                        <span className="text-xs font-semibold text-slate-750">Store Hours & Contact Info</span>
                        <p className="text-[10px] text-slate-405">Displays business hours and contact cards.</p>
                      </div>
                    </label>
                  </div>

                  {/* Feature 4: Newsletter Signup */}
                  <div className="space-y-1">
                    <label className="flex items-start space-x-3 cursor-pointer p-1">
                      <input 
                        type="checkbox" 
                        checked={features.newsletter} 
                        onChange={(e) => setFeatures(prev => ({ ...prev, newsletter: e.target.checked }))}
                        className="mt-0.5 rounded text-indigo-650 focus:ring-indigo-500 h-4 w-4 border-slate-300"
                      />
                      <div>
                        <span className="text-xs font-semibold text-slate-750">Newsletter Signup Form</span>
                        <p className="text-[10px] text-slate-405">Adds an interactive subscription banner.</p>
                      </div>
                    </label>
                  </div>

                  {/* Feature 5: Live Chat Widget */}
                  <div className="space-y-1">
                    <label className="flex items-start space-x-3 cursor-pointer p-1">
                      <input 
                        type="checkbox" 
                        checked={features.liveChat} 
                        onChange={(e) => setFeatures(prev => ({ ...prev, liveChat: e.target.checked }))}
                        className="mt-0.5 rounded text-indigo-650 focus:ring-indigo-500 h-4 w-4 border-slate-300"
                      />
                      <div>
                        <span className="text-xs font-semibold text-slate-750">Live Chat Simulator</span>
                        <p className="text-[10px] text-slate-405">Adds an interactive floating chat bubble to preview.</p>
                      </div>
                    </label>
                  </div>

                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Edit Feature Content</label>
                    <input type="text" value={storeHours} onChange={(e) => setStoreHours(e.target.value)} placeholder="Store hours" className="w-full border border-slate-200 rounded-xl px-3 py-2 text-[10px] focus:outline-none focus:border-indigo-500" />
                    <input type="text" value={storeAddress} onChange={(e) => setStoreAddress(e.target.value)} placeholder="Store address" className="w-full border border-slate-200 rounded-xl px-3 py-2 text-[10px] focus:outline-none focus:border-indigo-500" />
                    <input type="text" value={storePhone} onChange={(e) => setStorePhone(e.target.value)} placeholder="Phone number" className="w-full border border-slate-200 rounded-xl px-3 py-2 text-[10px] focus:outline-none focus:border-indigo-500" />
                    <input type="text" value={newsletterText} onChange={(e) => setNewsletterText(e.target.value)} placeholder="Newsletter description" className="w-full border border-slate-200 rounded-xl px-3 py-2 text-[10px] focus:outline-none focus:border-indigo-500" />
                    <textarea value={testimonialText} onChange={(e) => setTestimonialText(e.target.value)} placeholder="Testimonial text" rows={2} className="w-full border border-slate-200 rounded-xl px-3 py-2 text-[10px] focus:outline-none focus:border-indigo-500 resize-none" />
                  </div>
                </div>
              )}

              {activeTab === 'products' && (
                <div className="space-y-3">
                  <div>
                    <h3 className="text-xs font-bold text-slate-750 uppercase">{t('editProducts')}</h3>
                    <p className="text-[10px] text-slate-400 mt-1">{language === 'ta' ? 'மாற்றங்கள் customer catalog மற்றும் website preview-ல் உடனே update ஆகும்.' : 'Changes update the customer ordering catalog and this website preview.'}</p>
                  </div>
                  <button type="button" onClick={handleAddProduct} className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-[10px] font-bold text-white hover:bg-indigo-700">
                    <Plus className="h-3 w-3" /> {t('addProduct')}
                  </button>
                  {editableProducts.map((product, index) => (
                    <div key={product.id} className="space-y-2 border border-slate-200 rounded-xl p-3">
                      <input
                        type="text"
                        value={product.name}
                        onChange={(e) => handleProductChange(index, 'name', e.target.value)}
                        className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-500"
                        placeholder={language === 'ta' ? 'பொருள் பெயர்' : 'Product name'}
                      />
                      <input
                        type="text"
                        value={product.category}
                        onChange={(e) => handleProductChange(index, 'category', e.target.value)}
                        className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-500"
                        placeholder={language === 'ta' ? 'வகை' : 'Category'}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={product.price}
                          onChange={(e) => handleProductChange(index, 'price', e.target.value)}
                          className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-500"
                          placeholder={language === 'ta' ? 'விலை (INR)' : 'Price (INR)'}
                        />
                        <input
                          type="number"
                          min="0"
                          value={product.stock}
                          onChange={(e) => handleProductChange(index, 'stock', e.target.value)}
                          className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-500"
                          placeholder={language === 'ta' ? 'கையிருப்பு' : 'Stock'}
                        />
                      </div>
                      <button type="button" onClick={() => handleDeleteProduct(index)} className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 hover:text-rose-700">
                        <Trash2 className="h-3 w-3" /> {language === 'ta' ? 'நீக்கவும்' : 'Remove'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick Publish alert */}
          {isPublished && (
            <div className="p-4 bg-emerald-50 border-t border-emerald-100 text-xs text-emerald-800 space-y-2">
              <span className="font-bold flex items-center">
                <Globe className="h-4 w-4 mr-1 text-emerald-600" /> Published Live!
              </span>
              <p className="text-[10px] text-slate-500">Your site changes are active. Customers can view your storefront.</p>
            </div>
          )}

        </div>

        {/* Live Preview Pane (Right Panel) */}
        <div className="flex-1 p-6 overflow-y-auto flex items-center justify-center bg-slate-100">
          <div 
            className={`bg-white shadow-2xl transition-all duration-300 overflow-hidden border border-slate-200/60 flex flex-col relative ${
              previewDevice === 'mobile' 
                ? 'w-80 h-[520px] rounded-3xl ring-8 ring-slate-800' 
                : 'w-full h-full rounded-xl'
            }`}
          >
            {/* Embedded Browser Header bar */}
            <div className="bg-slate-50 px-4 py-2 border-b border-slate-100 flex items-center space-x-2 text-[10px] text-slate-400 select-none">
              <div className="flex space-x-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-455 bg-rose-400/80"></span>
                <span className="h-2 w-2 rounded-full bg-amber-455 bg-amber-400/80"></span>
                <span className="h-2 w-2 rounded-full bg-emerald-455 bg-emerald-400/80"></span>
              </div>
              <div className="flex-1 bg-white border border-slate-200 rounded px-2 py-0.5 text-center truncate font-mono text-[9px]">
                {storefrontUrl}
              </div>
              <ExternalLink className="h-3 w-3 text-slate-350" />
            </div>

            {/* Live Web Content Render */}
            <div className={`flex-1 overflow-y-auto font-sans ${themeAnimation}`}>
              
              {/* Promo Announcement Banner */}
              {features.promoBanner && (
                <div className={`bg-gradient-to-r ${selectedTheme.bg} text-white text-center py-1.5 px-4 text-[10px] font-bold tracking-wide animate-fade-in relative z-25`}>
                  {promoText}
                </div>
              )}

              {/* Store Header navbar */}
              <nav className="bg-white border-b border-slate-100 px-6 py-3.5 flex items-center justify-between animate-slide-down">
                <span className={`text-base font-extrabold tracking-tight ${selectedTheme.text}`}>{storeName}</span>
                <div className="flex items-center space-x-4 text-xs font-semibold text-slate-655">
                  <span className="hover:text-slate-900 cursor-pointer">Shop</span>
                  <span className="hover:text-slate-900 cursor-pointer">About</span>
                  <span className="relative">
                    <ShoppingBag className="h-4.5 w-4.5 text-slate-500 hover:text-slate-900 cursor-pointer" />
                    <span className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 bg-rose-500 rounded-full flex items-center justify-center text-[8px] text-white">0</span>
                  </span>
                </div>
              </nav>

              {/* Hero Section Banner */}
              <div className={`bg-gradient-to-br ${selectedTheme.bg} px-6 py-10 md:py-14 text-white text-center animate-gradient-shift`}>
                <div className="space-y-3.5 max-w-2xl mx-auto">
                  <h2 className="text-xl md:text-2xl font-black leading-tight tracking-tight animate-fade-in-up">{heroTitle}</h2>
                  <p className="text-[11px] text-white/80 leading-relaxed font-medium animate-fade-in-up animation-delay-150">{heroSubtitle}</p>
                  <button className="bg-white hover:bg-slate-100 text-slate-900 font-bold px-4 py-2 rounded-lg text-xs shadow transition-all hover:-translate-y-1 hover:shadow-lg animate-fade-in-up animation-delay-300">
                    Browse Inventory
                  </button>
                </div>
              </div>

              {/* Customer-focused story section */}
              <div className="px-6 py-10 bg-white border-b border-slate-100 space-y-5 animate-fade-in-up animation-delay-150">
                <div className="max-w-2xl mx-auto text-center space-y-2">
                  <span className={`text-[9px] font-bold uppercase tracking-[0.18em] ${selectedTheme.text}`}>A better way to shop</span>
                  <h3 className="text-lg font-black text-slate-900">{storyTitle}</h3>
                  <p className="text-[11px] leading-relaxed text-slate-500">{storyText}</p>
                </div>
                <div className={`grid gap-3 ${previewDevice === 'mobile' ? 'grid-cols-1' : 'grid-cols-3'}`}>
                  {benefits.map((benefit, index) => (
                    <div key={index} style={{ animationDelay: `${index * 120}ms` }} className="border-t-2 border-slate-200 pt-3 text-center animate-fade-in-up hover-lift">
                      <span className={`text-xl font-black ${selectedTheme.text}`}>0{index + 1}</span>
                      <p className="text-[10px] font-bold text-slate-700 mt-1">{benefit}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`px-6 py-10 bg-gradient-to-br ${selectedTheme.bg} text-white text-center space-y-2 animate-gradient-shift`}>
                <h3 className="text-lg font-black">{ctaTitle}</h3>
                <p className="text-[11px] text-white/80 max-w-md mx-auto">{ctaText}</p>
                <button className="mt-2 bg-white text-slate-900 font-bold px-4 py-2 rounded-lg text-xs shadow transition-all hover:-translate-y-1 hover:shadow-lg">Visit our store</button>
              </div>

              {/* Testimonials Section */}
              {features.testimonials && (
                <div className="px-6 py-8 bg-slate-50/50 border-t border-slate-100 space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">What Our Customers Say</h3>
                        <p className="text-[10px] text-slate-400">Hear directly from our verified store patrons</p>
                  </div>
                  <div className={`grid gap-4 ${previewDevice === 'mobile' ? 'grid-cols-1' : 'grid-cols-2'}`}>
                    {getTestimonials().map((t, idx) => (
                      <div key={idx} style={{ animationDelay: `${idx * 150}ms` }} className="bg-white border border-slate-200/60 rounded-xl p-3.5 shadow-xs animate-fade-in-up hover-lift">
                        <div className="flex items-center space-x-0.5 text-amber-400 mb-1.5">
                          {[...Array(t.rating)].map((_, i) => (
                            <span key={i} className="text-xs">★</span>
                          ))}
                        </div>
                        <p className="text-[10.5px] italic text-slate-600 leading-relaxed">"{testimonialText || t.text}"</p>
                        <span className="block text-[9px] font-bold text-slate-400 mt-2">— {t.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Store Hours & Contact Info */}
              {features.businessHours && (
                <div className="px-6 py-8 border-t border-slate-100 space-y-4 bg-white">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Store Location & Hours</h3>
                    <p className="text-[10px] text-slate-400">Drop by and visit us or get in touch</p>
                  </div>
                  <div className={`grid gap-4 ${previewDevice === 'mobile' ? 'grid-cols-1' : 'grid-cols-2'}`}>
                    <div className="border border-slate-200/60 rounded-xl p-3.5 space-y-2 bg-slate-50/20 animate-fade-in-left hover-lift">
                      <h4 className="text-xs font-bold text-slate-700 flex items-center">
                        <Clock className="h-3.5 w-3.5 mr-1 text-slate-400" /> Store Hours
                      </h4>
                      <div className="text-[10px] text-slate-500 space-y-1">
                        <div className="flex justify-between"><span>Hours:</span> <span className="font-semibold text-slate-700">{storeHours}</span></div>
                      </div>
                    </div>
                    <div className="border border-slate-200/60 rounded-xl p-3.5 space-y-2 bg-slate-50/20 animate-fade-in-right hover-lift">
                      <h4 className="text-xs font-bold text-slate-700 flex items-center">
                        <Globe className="h-3.5 w-3.5 mr-1 text-slate-400" /> Contact Info
                      </h4>
                      <div className="text-[10px] text-slate-500 space-y-1.5">
                        <p>📍 <span className="font-medium text-slate-600">{storeAddress}</span></p>
                        <p>📞 <span className="font-medium text-slate-600">{storePhone}</span></p>
                        <p>✉️ <span className="font-medium text-slate-600">hello@{storeName.toLowerCase().replace(/\s+/g, '')}.com</span></p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Newsletter Signup */}
              {features.newsletter && (
                <div className="border-t border-slate-100 px-6 py-8 text-center bg-slate-50 space-y-4">
                  <div className="max-w-md mx-auto space-y-1.5">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Stay Updated</h3>
                    <p className="text-[10px] text-slate-500">{newsletterText}</p>
                  </div>
                  {isSubscribed ? (
                    <div className="max-w-xs mx-auto flex items-center justify-center space-x-1.5 bg-emerald-50 border border-emerald-250 text-emerald-700 px-3.5 py-1.5 rounded-xl text-[10px] font-bold animate-pulse-slow">
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Subscribed successfully!</span>
                    </div>
                  ) : (
                    <div className="max-w-xs mx-auto flex items-center space-x-1.5">
                      <input 
                        type="email" 
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="Enter your email"
                        className="flex-1 border border-slate-200 rounded-xl px-3 py-1.5 text-[10px] focus:outline-none focus:border-indigo-500"
                      />
                      <button 
                        onClick={() => {
                          if (emailInput.trim()) {
                            setIsSubscribed(true);
                            setEmailInput('');
                          }
                        }}
                        className={`text-[10px] text-white font-bold px-3 py-1.5 rounded-xl ${selectedTheme.activeBg} ${selectedTheme.hoverBg} transition-colors`}
                      >
                        Subscribe
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Share & Connect QR Code Section */}
              <div className="border-t border-slate-150 px-6 py-8 bg-white text-center space-y-4">
                <div className="max-w-sm mx-auto space-y-1">
                  <h3 className="text-xs font-extrabold text-slate-800 flex items-center justify-center space-x-1">
                    <QrCode className="h-4 w-4 text-slate-550" />
                    <span>Scan to Shop on the Go</span>
                  </h3>
                  <p className="text-[9.5px] text-slate-400 font-medium">Open your mobile camera to scan this code and view our live storefront on your phone!</p>
                </div>
                
                <div className="inline-block p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 shadow-inner animate-float hover-lift">
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=${encodeURIComponent(storefrontUrl)}`}
                    alt="Store QR Code" 
                    title="Scan to open the customer storefront"
                    onClick={async () => {
                      await onSaveWebsite(getWebsiteConfig());
                      window.open(storefrontUrl, '_blank', 'noopener,noreferrer');
                    }}
                    className="h-28 w-28 mx-auto cursor-pointer bg-white p-1 rounded"
                  />
                  <div className="mt-2 text-[8.5px] font-mono text-slate-450 tracking-tight break-all max-w-[150px] mx-auto leading-normal">
                    {storefrontUrl}
                  </div>
                </div>

                <div className="flex flex-col items-center gap-2">
                  <div className="flex items-center gap-1.5 max-w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5">
                    <Link2 className="h-3.5 w-3.5 flex-shrink-0 text-indigo-500" />
                    <a href={storefrontUrl} target="_blank" rel="noreferrer" className="max-w-[210px] truncate text-[9px] font-semibold text-indigo-600 hover:underline">{storefrontUrl}</a>
                    <button onClick={handleCopyLink} className="flex-shrink-0 text-slate-500 hover:text-indigo-600" title="Copy storefront link">
                      {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <button 
                    onClick={() => {
                      onSaveWebsite(getWebsiteConfig());
                      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(storefrontUrl)}`;
                      window.open(qrUrl, '_blank');
                    }}
                    className="text-[9.5px] font-bold text-slate-550 hover:text-indigo-650 flex items-center space-x-1 border border-slate-200 hover:border-indigo-200 bg-slate-50 hover:bg-indigo-50/20 px-2.5 py-1 rounded-lg transition-all"
                  >
                    <span>Download QR Code Image</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
              </div>

              {/* Footer */}
              <footer className="bg-slate-50 border-t border-slate-100 py-6 px-6 text-center text-[10px] text-slate-400 space-y-1">
                <p>&copy; 2026 {storeName}. All rights reserved.</p>
                <p>Created by Jen AI Assistant.</p>
              </footer>

            </div>

            {/* Live Chat Simulator Bubble & Window */}
            {features.liveChat && (
              <div className="absolute bottom-4 right-4 z-40 font-sans flex flex-col items-end">
                {chatOpen && (
                  <div className="w-60 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col mb-2.5 animate-fade-in-up">
                    {/* Chat Header */}
                    <div className={`px-3 py-1.5 text-white flex items-center justify-between text-[10px] font-bold bg-gradient-to-r ${selectedTheme.bg}`}>
                      <div className="flex items-center space-x-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-450 animate-pulse"></span>
                        <span>{storeName} Support</span>
                      </div>
                      <button 
                        onClick={() => setChatOpen(false)}
                        className="text-white/80 hover:text-white font-bold p-0.5"
                      >
                        ✕
                      </button>
                    </div>

                    {/* Chat Messages */}
                    <div className="h-32 overflow-y-auto p-2.5 space-y-2 bg-slate-50/50 text-[10px]">
                      {chatMessages.map((msg, i) => (
                        <div key={i} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[85%] px-2 py-1 rounded-lg shadow-2xs ${
                            msg.sender === 'user' 
                              ? `${selectedTheme.activeBg} text-white rounded-br-none` 
                              : 'bg-white text-slate-705 border border-slate-100 rounded-bl-none'
                          }`}>
                            <p className="leading-relaxed whitespace-pre-line">{msg.text}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Chat Input */}
                    <div className="p-1 border-t border-slate-100 flex bg-white">
                      <input 
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const userTxt = chatInput.trim();
                            if (!userTxt) return;
                            setChatMessages(prev => [...prev, { sender: 'user', text: userTxt }]);
                            setChatInput('');
                            setTimeout(() => {
                              let botTxt = "Thanks for your message! Our team will get back to you shortly.";
                              if (userTxt.toLowerCase().includes('price') || userTxt.toLowerCase().includes('cost')) {
                                botTxt = "All product prices are listed directly on our page. You can add items to your cart to see the order total!";
                              } else if (userTxt.toLowerCase().includes('hour') || userTxt.toLowerCase().includes('open') || userTxt.toLowerCase().includes('time')) {
                                botTxt = "Our store hours are Mon-Fri 8 AM - 9 PM, Sat 9 AM - 8 PM, Sun 10 AM - 6 PM.";
                              } else if (userTxt.toLowerCase().includes('delivery') || userTxt.toLowerCase().includes('ship')) {
                                botTxt = "Yes, we offer local delivery within a 5-mile radius! Checkout to check availability.";
                              }
                              setChatMessages(prev => [...prev, { sender: 'bot', text: botTxt }]);
                            }, 800);
                          }
                        }}
                        placeholder="Type a message..."
                        className="flex-1 border border-slate-200 rounded px-2 py-0.5 text-[9px] focus:outline-none focus:border-indigo-500 animate-fade-in"
                      />
                      <button 
                        onClick={() => {
                          const userTxt = chatInput.trim();
                          if (!userTxt) return;
                          setChatMessages(prev => [...prev, { sender: 'user', text: userTxt }]);
                          setChatInput('');
                          setTimeout(() => {
                            let botTxt = "Thanks for your message! Our team will get back to you shortly.";
                            if (userTxt.toLowerCase().includes('price') || userTxt.toLowerCase().includes('cost')) {
                              botTxt = "All product prices are listed directly on our page. You can add items to your cart to see the total!";
                            } else if (userTxt.toLowerCase().includes('hour') || userTxt.toLowerCase().includes('open')) {
                              botTxt = "Our hours are Mon-Fri 8 AM - 9 PM, Sat 9 AM - 8 PM, Sun 10 AM - 6 PM.";
                            }
                            setChatMessages(prev => [...prev, { sender: 'bot', text: botTxt }]);
                          }, 800);
                        }}
                        className={`ml-1 px-2 py-0.5 rounded text-white font-semibold text-[9px] ${selectedTheme.activeBg} ${selectedTheme.hoverBg}`}
                      >
                        Send
                      </button>
                    </div>
                  </div>
                )}

                {/* Floating Bubble Button */}
                <button 
                  onClick={() => setChatOpen(!chatOpen)}
                  className={`h-9 w-9 rounded-full text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105 ${selectedTheme.activeBg} ${selectedTheme.hoverBg}`}
                >
                  <MessageSquare className="h-4.5 w-4.5" />
                </button>
              </div>
            )}

          </div>
        </div>

      </div>

    </div>
  );
}
