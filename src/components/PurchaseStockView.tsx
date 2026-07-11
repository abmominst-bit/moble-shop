import { useState, useEffect } from 'react';
import { Smartphone, ShoppingCart, Layers } from 'lucide-react';
import ProductsView from './ProductsView';
import PurchaseView from './PurchaseView';

interface PurchaseStockViewProps {
  onPrintInvoice: (invoiceType: 'purchase' | 'sale', id: string, shouldDownload?: boolean) => void;
  initialSubTab?: 'stock' | 'purchase';
}

export default function PurchaseStockView({ onPrintInvoice, initialSubTab = 'stock' }: PurchaseStockViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'stock' | 'purchase'>(initialSubTab);

  useEffect(() => {
    setActiveSubTab(initialSubTab);
  }, [initialSubTab]);

  return (
    <div className="space-y-6">
      {/* Page Header & Segmented Sub-Tab Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-100 p-5 rounded-3xl shadow-sm">
        <div>
          <h1 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-600" />
            <span>Purchase & Stock</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage your store's mobile handsets, stock levels, and supplier purchase bills
          </p>
        </div>

        {/* Premium Segmented Switcher */}
        <div className="bg-slate-100/80 p-1.5 rounded-2xl flex items-center gap-1 self-start md:self-auto border border-slate-200/50">
          <button
            onClick={() => setActiveSubTab('stock')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 ${
              activeSubTab === 'stock'
                ? 'bg-white text-slate-900 shadow-md shadow-slate-200/40'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Smartphone className="w-4 h-4 text-blue-600" />
            <span>Stock Inventory</span>
          </button>
          
          <button
            onClick={() => setActiveSubTab('purchase')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 ${
              activeSubTab === 'purchase'
                ? 'bg-white text-slate-900 shadow-md shadow-slate-200/40'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <ShoppingCart className="w-4 h-4 text-emerald-600" />
            <span>Purchase Inventory</span>
          </button>
        </div>
      </div>

      {/* Render Active View */}
      <div className="transition-all duration-300">
        {activeSubTab === 'stock' ? (
          <ProductsView />
        ) : (
          <PurchaseView onPrintInvoice={onPrintInvoice} />
        )}
      </div>
    </div>
  );
}
