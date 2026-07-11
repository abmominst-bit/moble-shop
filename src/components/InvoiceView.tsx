import { useState, useEffect } from 'react';
import { FileText, Printer, ChevronRight, Smartphone, Mail, Phone, MapPin, Loader2, Store, Edit, Check, RotateCcw, Download } from 'lucide-react';
import { fetchPurchases, fetchSales, fetchShopInfos } from '../lib/db';
import { Purchase, Sale, ShopInfo } from '../types';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface InvoiceViewProps {
  selectedInvoiceType: 'purchase' | 'sale' | null;
  selectedInvoiceId: string | null;
  autoPrint?: boolean;
  initialTerms?: string;
  autoDownload?: boolean;
  onDownloadComplete?: () => void;
}

export default function InvoiceView({ 
  selectedInvoiceType, 
  selectedInvoiceId, 
  autoPrint = false, 
  initialTerms,
  autoDownload = false,
  onDownloadComplete
}: InvoiceViewProps) {
  const [sales, setSales] = useState<Sale[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [shopInfo, setShopInfo] = useState<ShopInfo | null>(null);

  // Active viewing state
  const [activeType, setActiveType] = useState<'purchase' | 'sale'>('sale');
  const [activeId, setActiveId] = useState<string>('');
  const [showSeal, setShowSeal] = useState(true);
  const [downloading, setDownloading] = useState(false);

  // Sync props to local states immediately when props change
  useEffect(() => {
    if (selectedInvoiceType) {
      setActiveType(selectedInvoiceType);
    }
  }, [selectedInvoiceType]);

  useEffect(() => {
    if (selectedInvoiceId) {
      setActiveId(selectedInvoiceId);
    }
  }, [selectedInvoiceId]);

  // Find active invoice
  const activeSale = sales.find((s) => s.id === activeId);
  const activePurchase = purchases.find((p) => p.id === activeId);
  const activeInvoice = activeType === 'sale' ? activeSale : activePurchase;

  const [customTerms, setCustomTerms] = useState<string>('');
  const [isEditingTerms, setIsEditingTerms] = useState(false);

  useEffect(() => {
    if (initialTerms) {
      setCustomTerms(initialTerms);
    } else if (activeInvoice) {
      setCustomTerms(activeInvoice.notes || '1. Warranty claim requires original receipt/invoice.\n2. No cash refunds or modifications after box seal open.\n3. Hardware services are provided under 12 months servicing warranty.');
    }
  }, [activeInvoice, initialTerms]);

  const isIframe = typeof window !== 'undefined' && window.self !== window.top;
  const printUrl = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}?print=true&type=${activeType}&id=${activeId}&terms=${encodeURIComponent(customTerms)}` : '';

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [s, p, shops] = await Promise.all([
          fetchSales(), 
          fetchPurchases(),
          fetchShopInfos()
        ]);
        setSales(s);
        setPurchases(p);
        if (shops && shops.length > 0) {
          setShopInfo(shops[0]);
        }

        // If explicitly passed, override defaults
        if (selectedInvoiceType && selectedInvoiceId) {
          setActiveType(selectedInvoiceType);
          setActiveId(selectedInvoiceId);
        } else {
          // Default to most recent sale
          if (s.length > 0) {
            setActiveType('sale');
            setActiveId(s[0].id);
          } else if (p.length > 0) {
            setActiveType('purchase');
            setActiveId(p[0].id);
          }
        }
      } catch (err) {
        console.error('Error loading invoices:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [selectedInvoiceType, selectedInvoiceId]);

  useEffect(() => {
    if (!loading && autoPrint && activeInvoice) {
      const timer = setTimeout(() => {
        window.focus();
        window.print();
      }, 1000); // 1-second delay to ensure fonts, assets, and SVG seals are beautifully rendered
      return () => clearTimeout(timer);
    }
  }, [loading, autoPrint, activeInvoice]);

  useEffect(() => {
    if (!loading && autoDownload && activeInvoice) {
      const timer = setTimeout(() => {
        handleDownload();
        if (onDownloadComplete) {
          onDownloadComplete();
        }
      }, 1200); // 1.2-second delay to ensure fonts, assets, and SVG seals are beautifully rendered before download
      return () => clearTimeout(timer);
    }
  }, [loading, autoDownload, activeInvoice]);

  const handlePrint = () => {
    window.focus();
    window.print();
  };

  const handleDownload = async () => {
    const element = document.getElementById('invoice_print_container');
    if (!element) return;
    
    setDownloading(true);
    // Wait for React to re-render the DOM to hide the Edit Terms buttons/elements before html2canvas captures it
    await new Promise(resolve => setTimeout(resolve, 150));

    // Canvas-based converter to translate oklab/oklch colors to rgba
    // Using an optimized lookup cache and a single persistent offscreen canvas
    const colorCache = new Map<string, string>();
    const canvasEl = document.createElement('canvas');
    canvasEl.width = 1;
    canvasEl.height = 1;
    const canvasCtx = canvasEl.getContext('2d');

    const convertCssValueColors = (val: string): string => {
      if (typeof val !== 'string') return val;
      if (!val.includes('oklab') && !val.includes('oklch')) return val;

      return val.replace(/okl(ch|ab)\([^)]+\)/g, (match) => {
        if (colorCache.has(match)) {
          return colorCache.get(match)!;
        }
        try {
          if (canvasCtx) {
            canvasCtx.clearRect(0, 0, 1, 1);
            canvasCtx.fillStyle = match;
            canvasCtx.fillRect(0, 0, 1, 1);
            const data = canvasCtx.getImageData(0, 0, 1, 1).data;
            const rgba = `rgba(${data[0]}, ${data[1]}, ${data[2]}, ${data[3] / 255})`;
            colorCache.set(match, rgba);
            return rgba;
          }
        } catch (e) {
          console.error('Error converting color chunk:', match, e);
        }
        return match;
      });
    };

    // Patch CSSStyleSheet/CSSGroupingRule prototypes to filter out oklab/oklch rules
    // which html2canvas does not support and crashes on.
    const patchedClasses: { cls: any; prop: string; desc: PropertyDescriptor }[] = [];
    const filterRules = (rules: any) => {
      const filtered: any = [];
      for (let i = 0; i < rules.length; i++) {
        const rule = rules[i];
        try {
          if (rule && rule.cssText) {
            const text = rule.cssText;
            if (text.includes('oklab') || text.includes('oklch')) {
              continue;
            }
          }
          filtered.push(rule);
        } catch (e) {
          // Cross-origin or other error, keep the rule
          filtered.push(rule);
        }
      }
      filtered.item = function(index: number) {
        return this[index] || null;
      };
      return filtered;
    };

    const classesToPatch = [
      { name: 'CSSStyleSheet', cls: typeof CSSStyleSheet !== 'undefined' ? CSSStyleSheet : null },
      { name: 'CSSGroupingRule', cls: typeof CSSGroupingRule !== 'undefined' ? CSSGroupingRule : null },
      { name: 'CSSMediaRule', cls: typeof CSSMediaRule !== 'undefined' ? CSSMediaRule : null },
      { name: 'CSSSupportsRule', cls: typeof CSSSupportsRule !== 'undefined' ? CSSSupportsRule : null },
      { name: 'CSSKeyframesRule', cls: typeof CSSKeyframesRule !== 'undefined' ? CSSKeyframesRule : null },
    ];

    classesToPatch.forEach(({ name, cls }) => {
      if (!cls || !cls.prototype) return;
      ['cssRules', 'rules'].forEach((prop) => {
        try {
          const desc = Object.getOwnPropertyDescriptor(cls.prototype, prop);
          if (desc && desc.get) {
            patchedClasses.push({ cls, prop, desc });
            const originalGet = desc.get;
            Object.defineProperty(cls.prototype, prop, {
              get() {
                try {
                  const rules = originalGet.call(this);
                  return rules ? filterRules(rules) : rules;
                } catch (e) {
                  return [];
                }
              },
              configurable: true
            });
          }
        } catch (err) {
          console.error(`Failed to patch ${name}.${prop}:`, err);
        }
      });
    });

    // Backup and patch window.getComputedStyle to intercept oklab/oklch values
    const originalGetComputedStyle = window.getComputedStyle;
    window.getComputedStyle = function(el, pseudoElt) {
      const style = originalGetComputedStyle.call(window, el, pseudoElt);
      return new Proxy(style, {
        get(target, prop) {
          if (typeof prop === 'string') {
            const val = target[prop as any];
            if (typeof val === 'function') {
              const boundFn = val.bind(target);
              return function(...args: any[]) {
                const result = boundFn(...args);
                if (typeof result === 'string' && (result.includes('oklab') || result.includes('oklch'))) {
                  return convertCssValueColors(result);
                }
                return result;
              };
            }
            if (typeof val === 'string' && (val.includes('oklab') || val.includes('oklch'))) {
              return convertCssValueColors(val);
            }
            return val;
          }
          return Reflect.get(target, prop);
        }
      });
    };

    // Backup and patch Element.prototype.getAttribute to intercept oklab/oklch values
    const originalGetAttribute = Element.prototype.getAttribute;
    Element.prototype.getAttribute = function(name) {
      const val = originalGetAttribute.call(this, name);
      if (typeof val === 'string' && (val.includes('oklab') || val.includes('oklch'))) {
        return convertCssValueColors(val);
      }
      return val;
    };

    // Backup and patch HTMLElement.prototype.style property getter
    const originalStyleDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'style');
    if (originalStyleDescriptor && originalStyleDescriptor.get) {
      const originalGet = originalStyleDescriptor.get;
      Object.defineProperty(HTMLElement.prototype, 'style', {
        get() {
          const style = originalGet.call(this);
          return new Proxy(style, {
            get(target, prop) {
              if (typeof prop === 'string') {
                const val = target[prop as any];
                if (typeof val === 'function') {
                  const boundFn = val.bind(target);
                  return function(...args: any[]) {
                    const result = boundFn(...args);
                    if (typeof result === 'string' && (result.includes('oklab') || result.includes('oklch'))) {
                      return convertCssValueColors(result);
                    }
                    return result;
                  };
                }
                if (typeof val === 'string' && (val.includes('oklab') || val.includes('oklch'))) {
                  return convertCssValueColors(val);
                }
                return val;
              }
              return Reflect.get(target, prop);
            }
          });
        },
        configurable: true
      });
    }

    try {
      const canvas = await html2canvas(element, {
        scale: 2, // higher scale for better PDF quality
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      const imgWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;
      
      // Add first page
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      
      // Handle multi-page if invoice is extremely long
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      pdf.save(`invoice_${invoiceNo}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      // Restore getComputedStyle, getAttribute, and style descriptor
      window.getComputedStyle = originalGetComputedStyle;
      Element.prototype.getAttribute = originalGetAttribute;
      if (originalStyleDescriptor) {
        Object.defineProperty(HTMLElement.prototype, 'style', originalStyleDescriptor);
      }

      // Restore the original class prototype descriptors
      patchedClasses.forEach(({ cls, prop, desc }) => {
        try {
          Object.defineProperty(cls.prototype, prop, desc);
        } catch (err) {
          console.error(`Failed to restore prototype property:`, err);
        }
      });
      setDownloading(false);
    }
  };

  // Render variables
  const invoiceNo = activeInvoice?.invoice_no || 'INV-2024-0000';
  const invoiceDate = activeInvoice ? (activeType === 'sale' ? (activeInvoice as Sale).sale_date : (activeInvoice as Purchase).purchase_date) : '-';
  const partyName = activeInvoice ? (activeType === 'sale' ? (activeInvoice as Sale).customer?.name || 'Walk-in Customer' : (activeInvoice as Purchase).supplier?.company || 'Supplier') : '-';
  const partyPhone = activeInvoice ? (activeType === 'sale' ? (activeInvoice as Sale).customer?.phone || '-' : (activeInvoice as Purchase).supplier?.phone || '-') : '-';
  const partyEmail = activeInvoice ? (activeType === 'sale' ? (activeInvoice as Sale).customer?.email || '-' : (activeInvoice as Purchase).supplier?.email || '-') : '-';
  const partyAddress = activeType === 'sale' ? (activeSale?.customer?.address || 'Walk-in Client') : 'Supplier Distribution Office';
  const items = activeType === 'sale' ? activeSale?.items : activePurchase?.items;

  return (
    <div className="space-y-6">
      
      {/* Top Controller Bar - Hidden when printing */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-100 p-4 rounded-2xl shadow-sm print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          
          {/* Invoice Type selection */}
          <select
            id="invoice_selector_type"
            value={activeType}
            onChange={(e) => {
              setActiveType(e.target.value as any);
              // reset id to first index of chosen type
              if (e.target.value === 'sale' && sales.length > 0) setActiveId(sales[0].id);
              else if (e.target.value === 'purchase' && purchases.length > 0) setActiveId(purchases[0].id);
            }}
            className="bg-slate-50 border border-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl text-slate-600 focus:outline-none"
          >
            <option value="sale">Sales Invoice</option>
            <option value="purchase">Purchase Bill</option>
          </select>

          {/* Invoice ID select */}
          <select
            id="invoice_selector_id"
            value={activeId}
            onChange={(e) => setActiveId(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl text-slate-600 focus:outline-none max-w-xs"
          >
            {activeType === 'sale' ? (
              sales.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.invoice_no} ({s.customer?.name || 'Walk-in Customer'})
                </option>
              ))
            ) : (
              purchases.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.invoice_no} ({p.supplier?.company})
                </option>
              ))
            )}
            {((activeType === 'sale' && sales.length === 0) || (activeType === 'purchase' && purchases.length === 0)) && (
              <option value="">No transactions recorded</option>
            )}
          </select>

          {/* Toggle Seal */}
          <label className="flex items-center gap-2 text-xs text-slate-600 font-semibold bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-xl cursor-pointer hover:bg-slate-100 transition select-none">
            <input
              id="checkbox_toggle_seal"
              type="checkbox"
              checked={showSeal}
              onChange={(e) => setShowSeal(e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
            />
            <span>Show Authorized Seal</span>
          </label>

        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {isIframe ? (
            <div className="flex flex-col gap-2 w-full sm:w-auto">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <a
                  id="btn_print_invoice_new_tab"
                  href={activeInvoice ? printUrl : undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-4 rounded-xl text-xs sm:text-sm transition shadow-md shadow-blue-500/10 ${!activeInvoice ? 'opacity-50 pointer-events-none' : ''}`}
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Receipt (Open in New Tab)</span>
                </a>
                <button
                  id="btn_print_invoice_direct"
                  onClick={handlePrint}
                  disabled={!activeInvoice}
                  className="flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 px-4 rounded-xl text-xs sm:text-sm transition border border-slate-200 disabled:opacity-50 cursor-pointer"
                  title="Direct print might be blocked inside preview sandboxes"
                >
                  <span>Direct Print</span>
                </button>
                <button
                  id="btn_download_invoice"
                  onClick={handleDownload}
                  disabled={!activeInvoice || downloading}
                  className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-4 rounded-xl text-xs sm:text-sm transition shadow-md shadow-emerald-500/10 disabled:opacity-50 cursor-pointer"
                >
                  {downloading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>{downloading ? 'Downloading...' : 'Download PDF'}</span>
                </button>
              </div>
              <p className="text-[10px] text-amber-600 font-bold bg-amber-50 border border-amber-100/50 rounded-lg px-2.5 py-1 text-center sm:text-left">
                ⚠️ Preview Mode: Direct print is blocked inside the preview pane. Please use "Open in New Tab" to print successfully!
              </p>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
              <button
                id="btn_print_invoice"
                onClick={handlePrint}
                disabled={!activeInvoice}
                className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 px-5 rounded-xl text-sm transition shadow-md shadow-blue-500/10 disabled:opacity-50 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Receipt</span>
              </button>
              <button
                id="btn_download_invoice"
                onClick={handleDownload}
                disabled={!activeInvoice || downloading}
                className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-5 rounded-xl text-sm transition shadow-md shadow-emerald-500/10 disabled:opacity-50 cursor-pointer"
              >
                {downloading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>{downloading ? 'Downloading...' : 'Download PDF'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : !activeInvoice ? (
        <div className="bg-white border border-slate-100 rounded-2xl p-12 text-center shadow-sm">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-600">No invoices generated</h3>
          <p className="text-xs text-slate-400 mt-1">Please record a Purchase Order or create a Sales Invoice first to print.</p>
        </div>
      ) : (
        <>
        
        {/* Complete Printable Invoice layout styled meticulously */}
        <div id="invoice_print_container" className="bg-white rounded-3xl p-8 max-w-4xl mx-auto shadow-2xl border border-slate-200 print:shadow-none print:border-0 print:p-6">
          
          {/* Header Section - Professional Brand Presentation */}
          <div className="border-b-3 border-blue-200 pb-8 mb-8 flex flex-col items-center text-center">
            {/* Logo & Shop Name */}
            <div className="flex flex-col items-center gap-4 mb-4">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-400 via-blue-600 to-blue-800 rounded-3xl flex items-center justify-center text-white font-black select-none text-2xl shadow-lg hover:shadow-xl transition-all border-2 border-blue-200">
                {(shopInfo?.name?.[0] || 'S').toUpperCase()}
              </div>
              <div>
                <h1 className="font-black text-4xl text-slate-900 tracking-tighter leading-tight drop-shadow-sm">
                  {shopInfo?.name || 'SINTHIYA'}
                </h1>
                <p className="text-base font-bold text-blue-600 tracking-widest mt-1 uppercase">
                  {shopInfo?.owner_name ? shopInfo.owner_name.split(' ')[0] : 'MOBILE SHOP'}
                </p>
              </div>
            </div>
            
            {/* Shop Description / Tagline */}
            <p className="text-sm text-slate-600 font-semibold leading-relaxed max-w-lg mb-4 italic tracking-wide">
              Proprietor: {shopInfo?.owner_name || 'Premium Mobile Handset Importers & General Accessories Supplier'}
            </p>
            
            {/* Address & Contact Info - Professional Layout */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-slate-700 text-xs font-semibold pt-4 border-t-2 border-slate-300">
              {(shopInfo?.address || 'Hat Pangashi, Nahid New market, Raiganj, Sirajganj, Bangladesh') && (
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" /> 
                  <span>{shopInfo?.address || 'Hat Pangashi, Nahid New market, Raiganj, Sirajganj, Bangladesh'}</span>
                </div>
              )}
              {(shopInfo?.phone || '+8801307-085310') && (
                <>
                  {(shopInfo?.address || 'Hat Pangashi, Nahid New market, Raiganj, Sirajganj, Bangladesh') && (
                    <span className="text-slate-300 hidden sm:inline">•</span>
                  )}
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" /> 
                    <span>{shopInfo?.phone || '+8801307-085310'}</span>
                  </div>
                </>
              )}
              {(shopInfo?.email || 'st225303@gmail.com') && (
                <>
                  {((shopInfo?.phone || '+8801307-085310')) && (
                    <span className="text-slate-300 hidden sm:inline">•</span>
                  )}
                  <div className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" /> 
                    <span>{shopInfo?.email || 'st225303@gmail.com'}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Invoice Meta Row - Styled like the reference image */}
          <div className="relative mb-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4 bg-gradient-to-r from-slate-50 to-blue-50 -mx-8 px-8 py-4 print:mx-0 print:px-0 print:py-3">
            {/* Left side - Badge */}
            <div>
              <span className={`inline-block text-xs font-black uppercase tracking-widest px-5 py-2.5 rounded-full shadow-md ${
                  activeType === 'sale' ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}>
                  {activeType === 'sale' ? 'Sales Invoice' : 'Supplier Bill'}
                </span>
              </div>
              
            {/* Right side - Invoice details in a modern card style */}
            <div className="sm:text-right space-y-2 text-xs bg-white border-2 border-slate-300 p-4 rounded-lg shadow-sm print:border print:shadow-none">
              <div className="flex sm:flex-col gap-3 sm:gap-1.5">
                <div>
                  <span className="text-slate-500 font-semibold text-xs block mb-0.5">Invoice No</span>
                  <span className="font-bold text-slate-900 font-mono text-base">{invoiceNo}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold text-xs block mb-0.5">Invoice Date</span>
                  <span className="font-semibold text-slate-700 text-sm">{invoiceDate}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold text-xs block mb-0.5">Payment Mode</span>
                  <span className="font-semibold text-slate-700">
                    <span className={`inline-block px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest ${
                      activeInvoice.payment_method === 'Cash' 
                        ? 'bg-blue-100 text-blue-700' 
                        : activeInvoice.payment_method === 'Credit'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-100 text-slate-700'
                    }`}>
                      {activeInvoice.payment_method}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Party Details (To / Bill From) - Styled like reference image */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8 mt-4">
            {/* Left Section - Billed To */}
            <div className="bg-gradient-to-br from-blue-50 via-blue-25 to-white border-2 border-blue-300 p-5 rounded-lg shadow-sm hover:shadow-md transition-shadow">
              <span className="text-xs font-black text-blue-700 uppercase tracking-widest block mb-4">
                {activeType === 'sale' ? 'Billed To (Customer)' : 'Billed To (Supplier)'}
              </span>
              <h3 className="font-extrabold text-slate-900 text-lg mb-3">{partyName}</h3>
              <div className="space-y-2">
                {partyPhone && partyPhone !== '-' && (
                  <p className="text-sm text-slate-700 font-medium">
                    <span className="text-slate-500 text-xs">Phone:</span> {partyPhone}
                  </p>
                )}
                {partyEmail && partyEmail !== '-' && (
                  <p className="text-sm text-slate-700 font-medium">
                    <span className="text-slate-500 text-xs">Email:</span> {partyEmail}
                  </p>
                )}
              </div>
            </div>

            {/* Right Section - Shipping & Logistics */}
            <div className="bg-gradient-to-br from-emerald-50 via-emerald-25 to-white border-2 border-emerald-300 p-5 rounded-lg shadow-sm hover:shadow-md transition-shadow">
              <span className="text-xs font-black text-emerald-700 uppercase tracking-widest block mb-4">
                Shipping & Logistics
              </span>
              <div className="flex items-start gap-2 mb-2">
                <svg className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/>
                </svg>
                <div>
                  <p className="text-sm font-bold text-emerald-700">Supplier Distribution Office</p>
                  <p className="text-sm text-slate-700 leading-relaxed font-medium mt-1">{partyAddress}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Invoice Items Table - Professional Layout */}
          <div className="border-2 border-slate-400 rounded-lg overflow-hidden mb-6 shadow-md">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-blue-700 via-blue-800 to-blue-900 text-white text-[10px] uppercase tracking-wide font-bold border-b-2 border-blue-950">
                  <th className="py-2 px-3 w-10 text-center text-[9px]">#</th>
                  <th className="py-2 px-3 text-[9px]">Item Description</th>
                  <th className="py-2 px-3 text-[9px]">Brand</th>
                  <th className="py-2 px-3 text-[9px]">Specs</th>
                  <th className="py-2 px-3 text-center text-[9px]">Qty</th>
                  <th className="py-2 px-3 text-right text-[9px]">Unit Price</th>
                  <th className="py-2 px-3 text-right text-[9px]">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-[11px] text-slate-700">
                {items?.map((item: any, idx) => (
                  <tr key={idx} className="hover:bg-blue-50/50 transition-all border-l-2 border-l-transparent hover:border-l-blue-500">
                    <td className="py-2 px-3 text-center text-slate-500 font-semibold">{idx + 1}</td>
                    <td className="py-2 px-3">
                      <span className="font-bold text-slate-900 block text-[10px]">{item.product?.name}</span>
                      <span className="text-[8px] text-slate-500 block mt-0 font-mono">SKU: {item.product?.sku}</span>
                    </td>
                    <td className="py-2 px-3 font-semibold text-slate-700 text-[10px]">{item.product?.brand}</td>
                    <td className="py-2 px-3 font-mono text-slate-600 text-[10px]">
                      {item.product?.ram} / {item.product?.rom}
                    </td>
                    <td className="py-2 px-3 text-center font-bold text-slate-800 text-[10px]">{item.qty}</td>
                    <td className="py-2 px-3 text-right font-semibold text-[10px]">
                      ৳ {Number(activeType === 'sale' ? item.sale_price : item.purchase_price).toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-right font-bold text-slate-800 text-[10px]">৳ {Number(item.total).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Invoice Terms and Calculations - Two Column Layout */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 mb-8 bg-gradient-to-b from-slate-50 to-white -mx-8 px-8 py-6 print:mx-0 print:px-0 print:py-0">
            
            {/* Left Column - Invoice Terms */}
            <div className="text-sm">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                  <span className="font-black text-slate-800 uppercase tracking-widest text-xs">Invoice Terms</span>
                </div>
                {(!isEditingTerms && !downloading) ? (
                  <button
                    onClick={() => setIsEditingTerms(true)}
                    className="print:hidden text-blue-600 hover:text-blue-700 font-bold text-[9px] flex items-center gap-1.5 transition select-none border border-blue-300 hover:border-blue-400 px-2 py-1 rounded-lg bg-blue-50 cursor-pointer"
                  >
                    <Edit className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                ) : !downloading ? (
                  <div className="print:hidden flex items-center gap-2">
                    <button
                      onClick={() => setIsEditingTerms(false)}
                      className="text-emerald-600 hover:text-emerald-700 font-bold text-[9px] flex items-center gap-1 transition select-none border border-emerald-300 px-2 py-1 rounded-lg bg-emerald-50 cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      <span>Save</span>
                    </button>
                    <button
                      onClick={() => {
                        setCustomTerms(activeInvoice?.notes || '1. Warranty claim requires original receipt/invoice.\n2. No cash refunds or medications after box seal open.\n3. Hardware services are provided under 12 months servicing warranty.');
                        setIsEditingTerms(false);
                      }}
                      className="text-slate-500 hover:text-slate-600 font-bold text-[9px] flex items-center gap-1 transition select-none border border-slate-300 px-2 py-1 rounded-lg bg-slate-50 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  </div>
                ) : null}
              </div>
              
              {(isEditingTerms && !downloading) ? (
                <textarea
                  value={customTerms}
                  onChange={(e) => setCustomTerms(e.target.value)}
                  className="print:hidden w-full h-28 text-xs p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-slate-700 resize-none font-medium leading-relaxed"
                  placeholder="Enter invoice terms or notes here..."
                />
              ) : (
                <div className="bg-slate-50 border-2 border-slate-200 p-5 rounded-xl">
                  <p className="leading-relaxed whitespace-pre-line text-slate-700 font-medium text-sm">
                    {customTerms || '1. Warranty claim requires original receipt/invoice.\n2. No cash refunds or medications after box seal open.\n3. Hardware services are provided under 12 months servicing warranty.'}
                  </p>
                </div>
              )}
            </div>

            {/* Right Column - Calculations */}
            <div className="space-y-4 text-sm">
              {/* Subtotal */}
              <div className="flex justify-between items-center gap-4 pb-2 border-b-2 border-slate-300">
                <span className="text-slate-700 font-bold text-xs">Subtotal Amount:</span>
                <span className="font-bold text-slate-900 font-mono text-sm">৳ {Number(activeInvoice.total_amount).toLocaleString()}</span>
              </div>
              
              {/* Amount Paid */}
              <div className="flex justify-between items-center gap-4 pb-2 border-b-2 border-slate-300">
                <span className="text-emerald-700 font-bold text-xs">Amount Paid:</span>
                <span className="font-bold text-emerald-800 font-mono text-sm">৳ {Number(activeInvoice.paid_amount).toLocaleString()}</span>
              </div>
              
              {/* Due / Outstanding */}
              <div className="flex justify-between items-center gap-4 mt-3 px-4 py-3 bg-gradient-to-br from-rose-100 via-rose-50 to-red-50 border-2 border-rose-300 rounded-lg shadow-sm">
                <span className="text-rose-800 font-bold uppercase text-[10px] tracking-wider">Due / Outstanding:</span>
                <span className="font-bold text-rose-900 font-mono text-base">৳ {Number(activeInvoice.due_amount).toLocaleString()}</span>
              </div>
            </div>

          </div>

          {/* Footer - Signature and Authorized Seal */}
          <div className="mt-6 pt-4 border-t-2 border-slate-300 flex justify-between items-flex-end text-[9px] text-slate-600 font-bold uppercase tracking-wider">
            {/* Customer Signature Section */}
            <div className="text-center">
              <div className="border-b-2 border-slate-400 mb-1 h-8 w-28" />
              <span className="inline-block text-slate-600 font-semibold text-[8px]">Customer Signature</span>
            </div>
            
            {/* Authorized Shop Seal Section */}
            <div className="text-center relative flex flex-col items-center">
              <div className="relative w-24 h-24 flex items-center justify-center mb-1">
                {showSeal && (
                  <div className="absolute w-32 h-32 -top-2 pointer-events-none select-none opacity-90 print:opacity-100 print:-top-4">
                    <svg viewBox="0 0 160 160" className="w-full h-full text-blue-800 fill-none stroke-blue-800" xmlns="http://www.w3.org/2000/svg">
                      {/* Outer double circles */}
                      <circle cx="80" cy="80" r="76" stroke="currentColor" strokeWidth="2.5" fill="none" />
                      <circle cx="80" cy="80" r="71" stroke="currentColor" strokeWidth="1" fill="none" />
                      
                      {/* Dashed circular divider */}
                      <circle cx="80" cy="80" r="50" stroke="currentColor" strokeWidth="1" strokeDasharray="3,3" fill="none" />
                      
                      {/* Inner circle */}
                      <circle cx="80" cy="80" r="46" stroke="currentColor" strokeWidth="1.2" fill="none" />
                      
                      {/* Curved Text Paths */}
                      <path id="seal-top-path" d="M 19 80 A 61 61 0 0 1 141 80" fill="none" stroke="none" />
                      <path id="seal-bottom-path" d="M 141 80 A 61 61 0 0 1 19 80" fill="none" stroke="none" />
                      
                      {/* Top Text */}
                      <text fontFamily="sans-serif" fontWeight="900" fontSize="9.5" fill="currentColor" letterSpacing="1">
                        <textPath href="#seal-top-path" startOffset="50%" textAnchor="middle">
                          • HAT PANGASHI •
                        </textPath>
                      </text>
                      
                      {/* Bottom Text */}
                      <text fontFamily="sans-serif" fontWeight="800" fontSize="7" fill="currentColor" letterSpacing="0.4">
                        <textPath href="#seal-bottom-path" startOffset="50%" textAnchor="middle">
                          NAHID NEW MARKET ★ RAIGANJ ★ SIRAJGANJ
                        </textPath>
                      </text>

                      {/* Stars on left and right inside the outer ring */}
                      <text x="14" y="83.5" fontFamily="sans-serif" fontSize="10" fontWeight="bold" textAnchor="middle" fill="currentColor" stroke="none">★</text>
                      <text x="146" y="83.5" fontFamily="sans-serif" fontSize="10" fontWeight="bold" textAnchor="middle" fill="currentColor" stroke="none">★</text>
                      
                      {/* Center Elements */}
                      {/* Smartphone with orbit */}
                      <g transform="translate(80, 48) scale(0.65)" stroke="currentColor" strokeWidth="1.5" fill="none">
                        <rect x="-10" y="-15" width="20" height="30" rx="3.5" strokeWidth="2" fill="none" />
                        <rect x="-7.5" y="-11" width="15" height="22" rx="1.5" strokeWidth="1" fill="none" />
                        <line x1="-3" y1="-13" x2="3" y2="-13" strokeWidth="1.5" strokeLinecap="round" />
                        <circle cx="0" cy="12" r="1.2" fill="currentColor" stroke="none" />
                        <path d="M -16 2 C -16 -6, 16 -6, 16 2 C 16 10, -12 10, -18 -1" strokeWidth="2.2" strokeLinecap="round" />
                      </g>
                      
                      {/* Center Text: SINTHIYA MOBILE SHOP */}
                      <text x="80" y="81" fontFamily="sans-serif" fontWeight="900" fontSize="12" textAnchor="middle" fill="currentColor" stroke="none" letterSpacing="0.2">
                        SINTHIYA
                      </text>
                      <text x="80" y="92" fontFamily="sans-serif" fontWeight="800" fontSize="8" textAnchor="middle" fill="currentColor" stroke="none" letterSpacing="0.4">
                        MOBILE SHOP
                      </text>
                      
                      {/* Thin line below center text with dot */}
                      <line x1="48" y1="98" x2="112" y2="98" stroke="currentColor" strokeWidth="0.8" />
                      <circle cx="80" cy="98" r="2" fill="currentColor" stroke="none" />
                      
                      {/* Shield with checkmark and laurels at the bottom */}
                      <g transform="translate(80, 114) scale(0.65)">
                        <path d="M -10 -8 L 10 -8 L 10 -2 C 10 4, 0 10, 0 10 C 0 10, -10 4, -10 -2 Z" fill="currentColor" stroke="none" />
                        <path d="M -4 0 L -1 3 L 4 -3" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        
                        <g transform="translate(-18, 0) rotate(-15)">
                          <path d="M 0 6 C -2 4, -4 0, -2 -4 C 0 -2, 2 2, 0 6 Z" fill="currentColor" stroke="none" />
                          <path d="M -4 0 C -6 -2, -8 -6, -6 -10 C -4 -8, -2 -4, -4 0 Z" fill="currentColor" stroke="none" />
                          <path d="M -8 -6 C -10 -8, -12 -12, -10 -16 C -8 -14, -6 -10, -8 -6 Z" fill="currentColor" stroke="none" />
                        </g>
                        <g transform="translate(18, 0) scale(-1, 1) rotate(-15)">
                          <path d="M 0 6 C -2 4, -4 0, -2 -4 C 0 -2, 2 2, 0 6 Z" fill="currentColor" stroke="none" />
                          <path d="M -4 0 C -6 -2, -8 -6, -6 -10 C -4 -8, -2 -4, -4 0 Z" fill="currentColor" stroke="none" />
                          <path d="M -8 -6 C -10 -8, -12 -12, -10 -16 C -8 -14, -6 -10, -8 -6 Z" fill="currentColor" stroke="none" />
                        </g>
                      </g>
                      
                      {/* Bangladesh curved at the very bottom arc of inner circle */}
                      <path id="seal-bangladesh-path" d="M 45 118 A 41 41 0 0 0 115 118" fill="none" stroke="none" />
                      <text fontFamily="sans-serif" fontWeight="900" fontSize="7" fill="currentColor" letterSpacing="0.8">
                        <textPath href="#seal-bangladesh-path" startOffset="50%" textAnchor="middle">
                          ★ BANGLADESH ★
                        </textPath>
                      </text>
                    </svg>
                  </div>
                )}
              </div>
              <div className="border-b-2 border-slate-400 mb-1 h-1 w-32" />
              <span className="text-slate-600 font-semibold text-[8px]">AUTHORIZED SHOP SEAL</span>
            </div>
          </div>

        </div>

        {/* Bottom Actions Bar - Hidden when printing */}
        <div className="flex justify-center gap-3 mt-6 print:hidden">
          <button
            id="btn_download_invoice_bottom"
            onClick={handleDownload}
            disabled={downloading}
            className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-6 rounded-xl text-sm transition shadow-md shadow-emerald-500/10 disabled:opacity-50 cursor-pointer"
          >
            {downloading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>{downloading ? 'Downloading...' : 'Download PDF'}</span>
          </button>
          
          <button
            id="btn_print_invoice_bottom"
            onClick={handlePrint}
            className="flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2 px-6 rounded-xl text-sm transition border border-slate-200 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Invoice</span>
          </button>
        </div>

        </>
      )}

    </div>
  );
}
