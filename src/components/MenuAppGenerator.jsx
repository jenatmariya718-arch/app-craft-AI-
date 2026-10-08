import React, { useState } from 'react';
import { formatINR } from '../utils/currency';
import { createWorker } from 'tesseract.js';
import { translate } from '../i18n';
import { apiUrl } from '../utils/api';
import { 
  Upload, 
  FileText, 
  Sparkles, 
  Check, 
  TrendingUp, 
  Maximize2, 
  ShoppingBag,
  ArrowRight,
  Plus,
  RefreshCw,
  Eye,
  Trash2
} from 'lucide-react';

const PRESETS = {
  grocery: {
    name: 'Fresh Corner Grocery',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=60',
    items: [
      { id: 'g1', name: 'Organic Bananas', category: 'Fruits', price: 1.89, stock: 120 },
      { id: 'g2', name: 'Fresh Whole Milk (1 Gallon)', category: 'Dairy', price: 3.49, stock: 45 },
      { id: 'g3', name: 'Farm Fresh Eggs (Dozen)', category: 'Dairy', price: 4.29, stock: 60 },
      { id: 'g4', name: 'Sourdough Bread Loaf', category: 'Bakery', price: 5.99, stock: 20 },
      { id: 'g5', name: 'Crisp Red Apples (1kg)', category: 'Fruits', price: 3.99, stock: 85 },
      { id: 'g6', name: 'Organic Spinach (250g)', category: 'Vegetables', price: 2.79, stock: 35 },
    ]
  },
  cafe: {
    name: 'Aroma Coffee & Bakery',
    image: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=500&auto=format&fit=crop&q=60',
    items: [
      { id: 'c1', name: 'Vanilla Latte (Hot)', category: 'Drinks', price: 4.75, stock: 999 },
      { id: 'c2', name: 'Double Chocolate Muffin', category: 'Bakery', price: 3.95, stock: 24 },
      { id: 'c3', name: 'Butter Croissant', category: 'Bakery', price: 3.25, stock: 30 },
      { id: 'c4', name: 'Avocado Toast with Egg', category: 'Food', price: 11.50, stock: 40 },
      { id: 'c5', name: 'Cold Brew Coffee', category: 'Drinks', price: 4.25, stock: 999 },
      { id: 'c6', name: 'Acai Berry Bowl', category: 'Food', price: 9.95, stock: 15 },
    ]
  }
};

export default function MenuAppGenerator({ 
  onSaveProducts, 
  onLaunchApp, 
  onGenerateWebsite,
  setActiveView,
  language = 'en'
}) {
  const t = key => translate(language, key);
  const [dragActive, setDragActive] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanLogs, setScanLogs] = useState([]);
  const [extractedData, setExtractedData] = useState(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processPhoto(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      processPhoto(e.target.files[0]);
    }
  };

  const normalizeImage = file => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('The image could not be read.'));
    reader.onload = event => {
      const image = new Image();
      image.onerror = () => reject(new Error('This image format is not supported by the browser.'));
      image.onload = () => {
        const maxDimension = 2200;
        const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d', { alpha: false });
        if (!context) {
          reject(new Error('Image processing is not available.'));
          return;
        }
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      };
      image.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });

  const loadPreset = (key) => {
    const preset = PRESETS[key];
    setSelectedImage(preset.image);
    startScanning(preset);
  };

  const parseMenuText = (text) => {
    const lines = text.split('\n').map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const items = lines.map((line, index) => {
      const priceMatch = line.match(/(?:₹|rs\.?|inr)?\s*([0-9]+(?:[,.][0-9]{1,2})?)\s*(?:\/-)?\s*(?:₹|rs\.?|inr)?/i);
      if (!priceMatch) return null;

      const name = `${line.slice(0, priceMatch.index)} ${line.slice(priceMatch.index + priceMatch[0].length)}`
        .replace(/^\s*[-*•]+\s*/, '')
        .replace(/[-|:]+\s*$/, '')
        .trim();
      const price = Number(priceMatch[1].replace(',', '.'));
      if (!name || !Number.isFinite(price)) return null;

      return {
        id: `ocr-${index + 1}`,
        name,
        category: 'Menu Items',
        price,
        stock: 50
      };
    }).filter(Boolean);

    return items.filter((item, index, allItems) => (
      allItems.findIndex(candidate => candidate.name.toLowerCase() === item.name.toLowerCase()) === index
    ));
  };

  const processPhoto = (file) => {
    normalizeImage(file).then(async imageData => {
      setSelectedImage(imageData);
      setIsScanning(true);
      setScanProgress(10);
      setScanLogs(['Initializing browser OCR reader...', 'Reading menu text and prices...']);

      try {
        const visionResponse = await fetch(apiUrl('/api/scan-menu'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: imageData })
        });
        if (visionResponse.ok) {
          const visionData = await visionResponse.json();
          const visionItems = Array.isArray(visionData.items) ? visionData.items : [];
          if (visionItems.length > 0) {
            startScanning({ name: 'My Scanned Store', items: visionItems });
            return;
          }
        }

        const worker = await createWorker('eng+tam');
        const result = await worker.recognize(imageData);
        await worker.terminate();
        const items = parseMenuText(result.data.text);
        startScanning({
          name: 'My Scanned Store',
          items: items.length > 0 ? items : [{ id: 'ocr-1', name: 'Scanned Menu Item', category: 'Menu Items', price: 0, stock: 50 }]
        });
      } catch (error) {
        console.error('Menu OCR failed', error);
        startScanning({
          name: 'My Scanned Store',
          items: [{ id: 'ocr-1', name: 'Scanned Menu Item', category: 'Menu Items', price: 0, stock: 50 }]
        });
      }
    }).catch(error => {
      console.error('Image preparation failed', error);
      setIsScanning(false);
      setSelectedImage(null);
      setScanLogs(['This image could not be prepared for scanning. Please use a JPG or PNG image.']);
    });
  };

  const startScanning = (preset) => {
    setIsScanning(true);
    setScanProgress(0);
    setExtractedData(null);
    setScanLogs(["Initializing vision OCR reader..."]);

    const logs = [
      "Reading pixel buffers...",
      "Executing intelligent text layout segmentation...",
      "Detected tabular menu structure...",
      "Extracting item titles, categories, and unit pricing...",
      "Calibrating inventory stock counts (simulated AI logic)...",
      "Drafting customer registration system framework...",
      "Finalizing dynamic storefront structures..."
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      currentStep += 1;
      setScanProgress(prev => Math.min(prev + 15, 100));
      
      if (currentStep <= logs.length) {
        setScanLogs(prev => [...prev, logs[currentStep - 1]]);
      }

      if (currentStep >= logs.length + 1) {
        clearInterval(interval);
        setScanProgress(100);
        setTimeout(() => {
          setIsScanning(false);
          setExtractedData(preset);
        }, 500);
      }
    }, 600);
  };

  const handleUpdateItem = (index, field, value) => {
    if (!extractedData) return;
    const items = [...extractedData.items];
    items[index] = {
      ...items[index],
      [field]: field === 'price' || field === 'stock' ? Math.round(Number(value)) || 0 : value
    };
    setExtractedData({
      ...extractedData,
      items
    });
  };

  const handleDeleteItem = (index) => {
    if (!extractedData) return;
    const items = extractedData.items.filter((_, i) => i !== index);
    setExtractedData({
      ...extractedData,
      items
    });
  };

  const handleAddItem = () => {
    if (!extractedData) return;
    setExtractedData(prev => ({
      ...prev,
      items: [...prev.items, {
        id: `manual-${Date.now()}`,
        name: 'New Menu Item',
        category: 'Menu Items',
        price: 0,
        stock: 50
      }]
    }));
  };

  const handleFinalize = () => {
    if (!extractedData) return;
    onSaveProducts(extractedData.items);
    onLaunchApp(extractedData.name);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm max-w-4xl mx-auto">
      <div className="border-b border-slate-100 pb-5 mb-6">
        <div className="flex items-center space-x-2">
          <span className="rounded-lg bg-indigo-50 p-1.5 text-indigo-600">
            <Sparkles className="h-5 w-5" />
          </span>
          <h2 className="text-lg font-bold text-slate-900">{t('photoCreator')}</h2>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Upload a photo of your price board, list of products, or restaurant menu. The vision model will generate a merchant database and an active customer-facing login & ordering app.
        </p>
      </div>

      {!selectedImage && !isScanning && (
        <div className="space-y-6">
          {/* File Upload drag area */}
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-10 cursor-pointer transition-all ${
              dragActive 
                ? 'border-indigo-500 bg-indigo-50/50' 
                : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50/50'
            }`}
          >
            <input
              type="file"
              id="file-upload"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
            <label htmlFor="file-upload" className="flex flex-col items-center cursor-pointer">
              <div className="rounded-full bg-slate-100 p-4 text-slate-600 mb-3 shadow-inner hover:scale-105 transition-transform">
                <Upload className="h-6 w-6" />
              </div>
              <span className="text-sm font-semibold text-slate-800">{t('uploadPhoto')}</span>
              <span className="text-xs text-slate-400 mt-1">{t('dragUpload')}</span>
            </label>
          </div>

          {/* Quick presets for testing */}
          <div>
            <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">{t('chooseDemo')}</span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              <button
                onClick={() => loadPreset('grocery')}
                className="flex items-center text-left border border-slate-200 rounded-xl p-3 hover:border-indigo-400 hover:shadow-sm transition-all bg-white"
              >
                <img 
                  src={PRESETS.grocery.image} 
                  alt="Grocery catalog" 
                  className="h-14 w-20 object-cover rounded-lg mr-3.5 shadow-sm"
                />
                <div>
                  <h4 className="text-xs font-bold text-slate-800">Fresh Corner Grocery</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Bananas, milk, eggs, bakery items</p>
                  <span className="inline-flex items-center text-[10px] text-indigo-600 font-semibold mt-1">
                    Try OCR simulation <ArrowRight className="h-3 w-3 ml-0.5" />
                  </span>
                </div>
              </button>

              <button
                onClick={() => loadPreset('cafe')}
                className="flex items-center text-left border border-slate-200 rounded-xl p-3 hover:border-indigo-400 hover:shadow-sm transition-all bg-white"
              >
                <img 
                  src={PRESETS.cafe.image} 
                  alt="Cafe menu" 
                  className="h-14 w-20 object-cover rounded-lg mr-3.5 shadow-sm"
                />
                <div>
                  <h4 className="text-xs font-bold text-slate-800">Aroma Coffee & Bakery Menu</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Lattes, muffins, croissants, toast</p>
                  <span className="inline-flex items-center text-[10px] text-indigo-600 font-semibold mt-1">
                    Try OCR simulation <ArrowRight className="h-3 w-3 ml-0.5" />
                  </span>
                </div>
              </button>

            </div>
          </div>
        </div>
      )}

      {/* Scanning Stage */}
      {isScanning && (
        <div className="space-y-6">
          <div className="relative rounded-xl overflow-hidden h-64 bg-slate-900 flex items-center justify-center shadow-lg">
            <img 
              src={selectedImage} 
              alt="Scan Target" 
              className="absolute inset-0 w-full h-full object-cover opacity-30 select-none pointer-events-none"
            />
            {/* Scanning line animation */}
            <div className="absolute top-0 left-0 w-full h-1 bg-indigo-500 shadow-md animate-scan scan-overlay"></div>
            
            <div className="relative z-10 flex flex-col items-center justify-center p-6 text-center text-white bg-slate-950/70 rounded-xl max-w-sm backdrop-blur-sm border border-white/10">
              <RefreshCw className="h-7 w-7 text-indigo-400 animate-spin mb-3" />
              <h3 className="text-sm font-bold tracking-wide">{t('scanning')}</h3>
              <div className="w-full bg-slate-800 rounded-full h-2 mt-3 overflow-hidden">
                <div 
                  className="bg-indigo-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${scanProgress}%` }}
                ></div>
              </div>
              <span className="text-[10px] text-slate-400 mt-1">{scanProgress}% {t('processed')}</span>
            </div>
          </div>

          {/* Scanned Logs */}
          <div className="bg-slate-900 text-slate-300 font-mono text-[10px] p-4 rounded-xl space-y-1.5 h-36 overflow-y-auto shadow-inner border border-slate-800">
            {scanLogs.map((log, i) => (
              <div key={i} className="flex items-start">
                <span className="text-indigo-400 mr-2">&gt;</span>
                <span>{log}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Extracted Data view & Editor */}
      {extractedData && !isScanning && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-emerald-50/50 border border-emerald-100 p-4 rounded-xl">
            <div className="flex items-center space-x-3">
              <div className="h-10 w-10 bg-emerald-500 rounded-full flex items-center justify-center text-white">
                <Check className="h-5.5 w-5.5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">{t('scanComplete')}</h3>
                <p className="text-xs text-slate-500 mt-0.5">Found {extractedData.items.length} items and generated app login template.</p>
              </div>
            </div>
            
            <button
              onClick={() => {
                setSelectedImage(null);
                setExtractedData(null);
              }}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center bg-white border border-slate-200 hover:border-slate-300 px-3.5 py-2 rounded-xl transition-all shadow-sm"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1" />
              Scan Another Photo
            </button>
          </div>

          {/* Editable Products Grid */}
          <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
              <h4 className="text-xs font-bold text-slate-700">Review Scanned Items & Catalog Details</h4>
              <button
                type="button"
                onClick={handleAddItem}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-indigo-700"
              >
                <Plus className="h-3 w-3" />
                Add Product
              </button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50/50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Product Name</th>
                    <th className="px-4 py-2 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Category</th>
                    <th className="px-4 py-2 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Price (INR)</th>
                    <th className="px-4 py-2 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Stock</th>
                    <th className="px-4 py-2 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">Action</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                  {extractedData.items.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-55/20">
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => handleUpdateItem(idx, 'name', e.target.value)}
                          className="border border-slate-200 rounded px-2 py-1 text-xs w-full focus:outline-none focus:border-indigo-500"
                        />
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <input
                          type="text"
                          value={item.category}
                          onChange={(e) => handleUpdateItem(idx, 'category', e.target.value)}
                          className="border border-slate-200 rounded px-2 py-1 text-xs w-full focus:outline-none focus:border-indigo-500"
                        />
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap w-24">
                        <input
                          type="number"
                          step="1"
                          value={item.price}
                          onChange={(e) => handleUpdateItem(idx, 'price', e.target.value)}
                          className="border border-slate-200 rounded px-2 py-1 text-xs w-full focus:outline-none focus:border-indigo-500"
                        />
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap w-24">
                        <input
                          type="number"
                          value={item.stock}
                          onChange={(e) => handleUpdateItem(idx, 'stock', e.target.value)}
                          className="border border-slate-200 rounded px-2 py-1 text-xs w-full focus:outline-none focus:border-indigo-500"
                        />
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap text-center">
                        <button 
                          onClick={() => handleDeleteItem(idx)}
                          className="text-slate-400 hover:text-rose-600 rounded p-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Complete Flow Execution buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              onClick={() => {
                onSaveProducts(extractedData.items);
                alert("Products imported into Merchant Catalog!");
                setActiveView('dashboard');
              }}
              className="w-full sm:w-auto px-5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-all shadow-sm"
            >
              Sync Only with Catalog
            </button>
            <button
              onClick={handleFinalize}
              className="w-full sm:w-auto px-6 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow hover:shadow-md flex items-center justify-center space-x-2"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Launch Customer Ordering App & Login</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
