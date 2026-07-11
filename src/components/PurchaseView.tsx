import React, { useState, useEffect } from 'react';
import {
  ShoppingCart,
  Users,
  Smartphone,
  Plus,
  Trash2,
  FileText,
  Save,
  Printer,
  RefreshCw,
  Loader2,
  AlertCircle,
  UploadCloud,
  Link2,
  Search,
  Pencil,
  X,
  Download,
  Image as ImageIcon,
  Calendar,
  Tag,
  DollarSign,
  Info
} from 'lucide-react';
import { fetchSuppliers, fetchProducts, addPurchase, fetchPurchases, deletePurchase, updatePurchase } from '../lib/db';
import { Supplier, Product, Purchase, PurchaseItem } from '../types';

interface PurchaseViewProps {
  onPrintInvoice: (invoiceType: 'purchase' | 'sale', id: string, shouldDownload?: boolean) => void;
}

const generateNextPurchaseInvoiceNo = (purchasesList: Purchase[]) => {
  let maxNum = 0;
  purchasesList.forEach((p) => {
    if (p.invoice_no && p.invoice_no.startsWith('PUR-MNK-')) {
      const numStr = p.invoice_no.substring(8);
      const num = parseInt(numStr, 10);
      if (!isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  });
  const nextNum = maxNum > 0 ? maxNum + 1 : purchasesList.length + 1;
  return `PUR-MNK-${String(nextNum).padStart(3, '0')}`;
};

export default function PurchaseView({ onPrintInvoice }: PurchaseViewProps) {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [allPurchases, setAllPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Main Form fields
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentStatus, setPaymentStatus] = useState<'Paid' | 'Due' | 'Partial'>('Paid');
  const [notes, setNotes] = useState('');
  const [paidAmount, setPaidAmount] = useState(0);

  // MAIN Form receipt image fields
  const [purchaseImage, setPurchaseImage] = useState('');
  const [isReceiptDragOver, setIsReceiptDragOver] = useState(false);

  // Item field selection
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [itemColor, setItemColor] = useState('Black');
  const [itemQty, setItemQty] = useState(1);
  const [itemPurchasePrice, setItemPurchasePrice] = useState(0);
  const [itemSalePrice, setItemSalePrice] = useState(0);

  // Added Purchase Items list (Stateful client side list before final DB commit)
  const [purchaseItems, setPurchaseItems] = useState<Omit<PurchaseItem, 'id' | 'purchase_id'>[]>([]);

  // History list, search & zoom states
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('All');
  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(null);

  // States for Editing
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<Purchase | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState('');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [s, p, pur] = await Promise.all([fetchSuppliers(), fetchProducts(), fetchPurchases()]);
        setSuppliers(s);
        setProducts(p);
        setAllPurchases(pur);

        // Auto-select first supplier and product
        if (s.length > 0) setSelectedSupplierId(s[0].id);
        if (p.length > 0) {
          setSelectedProductId(p[0].id);
          setSelectedProduct(p[0]);
          setItemPurchasePrice(Number(p[0].purchase_price));
          setItemSalePrice(Number(p[0].sale_price));
        }

        // Set default invoice no
        setInvoiceNo(generateNextPurchaseInvoiceNo(pur));
        setPurchaseDate(new Date().toISOString().split('T')[0]);
      } catch (err) {
        console.error('Error loading purchase module data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Update specs when product selection changes
  const handleProductChange = (productId: string) => {
    setSelectedProductId(productId);
    const prod = products.find((p) => p.id === productId) || null;
    setSelectedProduct(prod);
    if (prod) {
      setItemPurchasePrice(Number(prod.purchase_price));
      setItemSalePrice(Number(prod.sale_price));
    }
  };

  // Add Item to the temporary basket
  const handleAddItemToList = () => {
    if (!selectedProductId || !selectedProduct) {
      setMessage({ text: 'Please select a product first.', type: 'error' });
      return;
    }
    if (itemQty <= 0) {
      setMessage({ text: 'Quantity must be at least 1.', type: 'error' });
      return;
    }

    const total = itemQty * itemPurchasePrice;

    // Add item to local basket list
    const newItem: Omit<PurchaseItem, 'id' | 'purchase_id'> = {
      product_id: selectedProductId,
      qty: itemQty,
      purchase_price: itemPurchasePrice,
      sale_price: itemSalePrice,
      total,
      product: {
        ...selectedProduct,
        color: itemColor // overwrite with user-selected color
      }
    };

    setPurchaseItems([...purchaseItems, newItem]);
    setMessage({ text: 'Item added to the purchase list successfully.', type: 'success' });
  };

  // Remove item from basket
  const handleRemoveItem = (index: number) => {
    setPurchaseItems(purchaseItems.filter((_, idx) => idx !== index));
  };

  // Reset module form
  const handleResetForm = (updatedPurchases?: Purchase[]) => {
    setPurchaseItems([]);
    const listToUse = updatedPurchases || allPurchases;
    setInvoiceNo(generateNextPurchaseInvoiceNo(listToUse));
    setNotes('');
    setPurchaseImage('');
    setPaidAmount(0);
    setMessage({ text: '', type: '' });
  };

  // Save the entire purchase to Supabase
  const handleSavePurchase = async () => {
    if (!selectedSupplierId) {
      setMessage({ text: 'Please select a supplier first.', type: 'error' });
      return;
    }
    if (purchaseItems.length === 0) {
      setMessage({ text: 'Please add at least one product item to the purchase list.', type: 'error' });
      return;
    }

    setSaving(true);
    setMessage({ text: '', type: '' });

    const totalAmount = purchaseItems.reduce((sum, item) => sum + item.total, 0);
    const dueAmount = Math.max(0, totalAmount - paidAmount);

    const purchasePayload = {
      invoice_no: invoiceNo,
      supplier_id: selectedSupplierId,
      purchase_date: purchaseDate,
      payment_method: paymentMethod,
      status: paymentStatus,
      notes,
      total_amount: totalAmount,
      paid_amount: paidAmount,
      due_amount: dueAmount,
      image_url: purchaseImage
    };

    try {
      const result = await addPurchase(purchasePayload, purchaseItems);
      if (result) {
        setMessage({ text: 'Purchase Order created and stock updated successfully!', type: 'success' });
        
        // Show printable invoice instantly!
        setTimeout(() => {
          onPrintInvoice('purchase', result.id);
        }, 1000);

        // Fetch fresh purchases list to update KPI counters and next invoice number sequence
        const pur = await fetchPurchases();
        setAllPurchases(pur);

        handleResetForm(pur);
      }
    } catch (err: any) {
      setMessage({ text: err.message || 'Error saving purchase order to the database.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  // Dynamic Edit purchase payment status / due amount math
  const handleEditFormMath = (updatedForm: any) => {
    const total = Number(updatedForm.total_amount) || 0;
    const paid = Number(updatedForm.paid_amount) || 0;
    const due = Math.max(0, total - paid);
    
    let status = updatedForm.status;
    if (paid === 0) {
      status = 'Due';
    } else if (paid >= total) {
      status = 'Paid';
    } else {
      status = 'Partial';
    }

    return {
      ...updatedForm,
      due_amount: due,
      status
    };
  };

  // Open Edit Modal
  const handleEditClick = (p: Purchase) => {
    setEditingPurchase(p);
    setEditForm({
      supplier_id: p.supplier_id,
      purchase_date: p.purchase_date,
      payment_method: p.payment_method,
      status: p.status,
      total_amount: p.total_amount,
      paid_amount: p.paid_amount,
      due_amount: p.due_amount,
      notes: p.notes || '',
      image_url: p.image_url || ''
    });
    setEditError('');
    setIsEditModalOpen(true);
  };

  // Save changes from Edit Modal
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPurchase) return;

    setEditSubmitting(true);
    setEditError('');

    try {
      await updatePurchase(editingPurchase.id, {
        supplier_id: editForm.supplier_id,
        purchase_date: editForm.purchase_date,
        payment_method: editForm.payment_method,
        status: editForm.status,
        total_amount: Number(editForm.total_amount),
        paid_amount: Number(editForm.paid_amount),
        due_amount: Number(editForm.due_amount),
        notes: editForm.notes,
        image_url: editForm.image_url
      });

      setIsEditModalOpen(false);
      setEditingPurchase(null);
      
      // Reload purchases list and products
      const [pur, prods] = await Promise.all([fetchPurchases(), fetchProducts()]);
      setAllPurchases(pur);
      setProducts(prods);
      
      setMessage({ text: 'Purchase Order updated successfully!', type: 'success' });
      handleResetForm(pur);
    } catch (err: any) {
      setEditError(err.message || 'Failed to update purchase order.');
    } finally {
      setEditSubmitting(false);
    }
  };

  // Delete Purchase Order
  const handleDeletePurchase = async (p: Purchase) => {
    const confirmMsg = `Are you sure you want to permanently delete this Purchase Order (${p.invoice_no})?\n\nThis will also adjust/reduce the stock counts of the items purchased in this order.`;
    if (!window.confirm(confirmMsg)) return;

    try {
      setLoading(true);
      await deletePurchase(p.id);
      
      // Reload purchases list and products
      const [pur, prods] = await Promise.all([fetchPurchases(), fetchProducts()]);
      setAllPurchases(pur);
      setProducts(prods);
      
      setMessage({ text: `Purchase Order ${p.invoice_no} deleted successfully and stock restored.`, type: 'success' });
      handleResetForm(pur);
    } catch (err: any) {
      alert('Failed to delete purchase: ' + (err.message || err));
    } finally {
      setLoading(false);
    }
  };

  // Calculations for current basket
  const basketTotalItems = purchaseItems.length;
  const basketTotalQty = purchaseItems.reduce((sum, item) => sum + item.qty, 0);
  const basketTotalAmount = purchaseItems.reduce((sum, item) => sum + item.total, 0);
  const basketDueAmount = Math.max(0, basketTotalAmount - paidAmount);

  // KPI Calculations from DB
  const totalPurchaseThisMonth = allPurchases.reduce((sum, p) => sum + Number(p.total_amount), 0);
  const totalPaidThisMonth = allPurchases.reduce((sum, p) => sum + Number(p.paid_amount), 0);
  const totalDueThisMonth = allPurchases.reduce((sum, p) => sum + Number(p.due_amount), 0);
  const totalSuppliersCount = suppliers.length;

  const filteredPurchases = allPurchases.filter((p) => {
    const supplierName = p.supplier ? (p.supplier.company || p.supplier.name || '') : '';
    const matchesSearch =
      p.invoice_no.toLowerCase().includes(historySearch.toLowerCase()) ||
      supplierName.toLowerCase().includes(historySearch.toLowerCase()) ||
      (p.notes || '').toLowerCase().includes(historySearch.toLowerCase());
    
    const matchesStatus = historyStatusFilter === 'All' || p.status === historyStatusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      
      {/* Top statistics summary bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        
        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm">
          <div className="w-9 h-9 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-3">
            <ShoppingCart className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Purchase</span>
          <h3 className="text-base font-bold text-slate-800 mt-1">৳ {totalPurchaseThisMonth.toLocaleString() || '85,400'}</h3>
          <span className="text-[9px] text-slate-400 block mt-0.5">This Month</span>
        </div>

        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm">
          <div className="w-9 h-9 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mb-3">
            <ShoppingCart className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Paid</span>
          <h3 className="text-base font-bold text-slate-800 mt-1">৳ {totalPaidThisMonth.toLocaleString() || '68,200'}</h3>
          <span className="text-[9px] text-slate-400 block mt-0.5">This Month</span>
        </div>

        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm">
          <div className="w-9 h-9 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center mb-3">
            <ShoppingCart className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Due Amount</span>
          <h3 className="text-base font-bold text-slate-800 mt-1">৳ {totalDueThisMonth.toLocaleString() || '17,200'}</h3>
          <span className="text-[9px] text-slate-400 block mt-0.5">This Month</span>
        </div>

        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm">
          <div className="w-9 h-9 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-3">
            <FileText className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Purchases</span>
          <h3 className="text-base font-bold text-slate-800 mt-1">{allPurchases.length || '18'}</h3>
          <span className="text-[9px] text-slate-400 block mt-0.5">This Month</span>
        </div>

        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm">
          <div className="w-9 h-9 bg-teal-50 text-teal-600 rounded-xl flex items-center justify-center mb-3">
            <Users className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Suppliers</span>
          <h3 className="text-base font-bold text-slate-800 mt-1">{totalSuppliersCount || '12'}</h3>
          <span className="text-[9px] text-slate-400 block mt-0.5">This Month</span>
        </div>

      </div>

      {/* Main Order Details Form */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-6">
        
        <div className="border-b border-slate-100 pb-4">
          <h2 className="font-bold text-slate-800 text-base">Purchase Details</h2>
          <p className="text-xs text-slate-400">Specify incoming supplier and transaction reference parameters</p>
        </div>

        {/* Form Inputs (Supplier, Invoice No, Purchase Date, Payment Method, Status) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          
          {/* Supplier Select */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Supplier *
            </label>
            <select
              id="purchase_supplier"
              value={selectedSupplierId}
              onChange={(e) => setSelectedSupplierId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.company || s.name}</option>
              ))}
              {suppliers.length === 0 && (
                <option value="">No suppliers - Add in Suppliers tab</option>
              )}
            </select>
          </div>

          {/* Invoice No */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Invoice No *
            </label>
            <input
              id="purchase_invoice"
              type="text"
              value={invoiceNo}
              onChange={(e) => setInvoiceNo(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-mono"
            />
          </div>

          {/* Purchase Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Purchase Date *
            </label>
            <input
              id="purchase_date"
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none"
            />
          </div>

          {/* Payment Method */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Payment Method *
            </label>
            <select
              id="purchase_payment_method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-sm"
            >
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="Bkash">Bkash</option>
              <option value="Nagad">Nagad</option>
            </select>
          </div>

          {/* Payment Status */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Payment Status *
            </label>
            <select
              id="purchase_status"
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value as any)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-sm"
            >
              <option value="Paid">Paid</option>
              <option value="Due">Due</option>
              <option value="Partial">Partial</option>
            </select>
          </div>

        </div>

        {/* Product Spec Row (Product Selection, RAM/ROM spec auto filling, color selector, pricing and Add to List) */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-4">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Add Product Item</span>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            
            {/* Product selection */}
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Product *</label>
              <div className="flex gap-2">
                {selectedProduct?.image_url && (
                  <div className="w-9 h-9 rounded-xl border border-slate-200 overflow-hidden shrink-0 bg-white flex items-center justify-center select-none shadow-sm">
                    <img src={selectedProduct.image_url} alt="Product" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  </div>
                )}
                <select
                  id="item_select_product"
                  value={selectedProductId}
                  onChange={(e) => handleProductChange(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                  ))}
                  {products.length === 0 && (
                    <option value="">No products - Add in Products tab</option>
                  )}
                </select>
              </div>
            </div>

            {/* Spec RAM ROM (Read-only view) */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">RAM / ROM</label>
              <div className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-slate-500 text-xs font-semibold font-mono h-9 flex items-center select-none">
                {selectedProduct ? `${selectedProduct.ram} / ${selectedProduct.rom}` : '-'}
              </div>
            </div>

            {/* Brand (Read-only view) */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Brand</label>
              <div className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-slate-500 text-xs font-bold h-9 flex items-center select-none">
                {selectedProduct ? selectedProduct.brand : '-'}
              </div>
            </div>

            {/* Screen Size (Read-only view) */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Screen Size</label>
              <div className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-slate-500 text-xs h-9 flex items-center select-none">
                {selectedProduct ? selectedProduct.screen_size : '-'}
              </div>
            </div>

            {/* Color selection */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Color</label>
              <input
                id="item_color"
                type="text"
                value={itemColor}
                onChange={(e) => setItemColor(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 text-sm focus:outline-none"
              />
            </div>

            {/* Quantity */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Quantity *</label>
              <input
                id="item_qty"
                type="number"
                min="1"
                value={itemQty}
                onChange={(e) => setItemQty(Math.max(1, Number(e.target.value)))}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 text-sm"
              />
            </div>

            {/* Purchase Price */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Purchase Price (৳)</label>
              <input
                id="item_purchase_price"
                type="number"
                min="0"
                value={itemPurchasePrice}
                onChange={(e) => setItemPurchasePrice(Number(e.target.value))}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 text-sm"
              />
            </div>

            {/* Sale Price */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Sale Price (৳)</label>
              <input
                id="item_sale_price"
                type="number"
                min="0"
                value={itemSalePrice}
                onChange={(e) => setItemSalePrice(Number(e.target.value))}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 text-sm"
              />
            </div>

            {/* Action Column for adding */}
            <div className="flex items-end">
              <button
                id="btn_add_item_to_list"
                type="button"
                onClick={handleAddItemToList}
                className="w-full h-9 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to List</span>
              </button>
            </div>

          </div>

        </div>

        {/* Message Banner for user actions */}
        {message.text && (
          <div className={`flex items-start gap-2 text-xs p-3.5 rounded-xl border ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
              : 'bg-rose-50 border-rose-100 text-rose-700'
          }`}>
            <AlertCircle className="w-4.5 h-4.5 shrink-0" />
            <span>{message.text}</span>
          </div>
        )}

        {/* Basket Items Table List */}
        <div className="overflow-x-auto border border-slate-100 rounded-2xl">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-400 text-xs uppercase tracking-wider font-semibold">
                <th className="py-2.5 px-4 w-12">#</th>
                <th className="py-2.5 px-4">Product Name</th>
                <th className="py-2.5 px-4">Brand</th>
                <th className="py-2.5 px-4">Specs</th>
                <th className="py-2.5 px-4">Color</th>
                <th className="py-2.5 px-4 text-center">Qty</th>
                <th className="py-2.5 px-4 text-right">Purchase Price</th>
                <th className="py-2.5 px-4 text-right">Sale Price</th>
                <th className="py-2.5 px-4 text-right">Total</th>
                <th className="py-2.5 px-4 text-right w-16">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-xs text-slate-600">
              {purchaseItems.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50/30">
                  <td className="py-2 px-4 text-slate-400">{idx + 1}</td>
                  <td className="py-2 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg border border-slate-100 bg-white overflow-hidden shrink-0 flex items-center justify-center select-none">
                        {item.product?.image_url ? (
                          <img src={item.product.image_url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        ) : (
                          <Smartphone className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </div>
                      <span className="font-bold text-slate-800">{item.product?.name}</span>
                    </div>
                  </td>
                  <td className="py-2 px-4">{item.product?.brand}</td>
                  <td className="py-2 px-4 font-mono">{item.product?.ram} / {item.product?.rom}</td>
                  <td className="py-2 px-4">{item.product?.color}</td>
                  <td className="py-2 px-4 text-center font-semibold">{item.qty}</td>
                  <td className="py-2 px-4 text-right">৳ {item.purchase_price.toLocaleString()}</td>
                  <td className="py-2 px-4 text-right">৳ {item.sale_price.toLocaleString()}</td>
                  <td className="py-2 px-4 text-right font-bold text-slate-800">৳ {item.total.toLocaleString()}</td>
                  <td className="py-2 px-4 text-right">
                    <button
                      id={`btn_delete_basket_item_${idx}`}
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="p-1 hover:bg-slate-100 rounded text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}

              {purchaseItems.length === 0 && (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400">
                    No items added to basket. Select product properties and click "Add to List".
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom Payment Info, Purchase Summary block and saving buttons */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-100">
          
          {/* Notes column with Receipt Attachment */}
          <div className="space-y-4">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Additional Information</span>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Notes</label>
              <textarea
                id="purchase_notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Enter any additional purchase notes..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            {/* Receipt Image Attachment option */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Purchase Receipt / Invoice Image</label>
              
              <div className="grid grid-cols-1 gap-2">
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsReceiptDragOver(true); }}
                  onDragLeave={() => setIsReceiptDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsReceiptDragOver(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => setPurchaseImage(reader.result as string);
                      reader.readAsDataURL(file);
                    }
                  }}
                  className={`border border-dashed rounded-xl p-3 flex flex-col items-center justify-center transition bg-slate-50 text-center cursor-pointer hover:bg-slate-100/50 ${
                    isReceiptDragOver ? 'border-blue-500 bg-blue-50/20' : 'border-slate-200'
                  }`}
                >
                  {purchaseImage ? (
                    <div className="relative w-full flex items-center justify-between gap-3 bg-white border border-emerald-100 p-2 rounded-lg">
                      <div className="flex items-center gap-2">
                        <img src={purchaseImage} alt="Receipt" referrerPolicy="no-referrer" className="w-8 h-8 rounded object-cover shadow-sm" />
                        <span className="text-[10px] text-emerald-600 font-bold">Receipt Attached</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPurchaseImage('')}
                        className="text-[10px] text-rose-500 hover:text-rose-700 font-bold bg-rose-50 px-2 py-1 rounded"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center justify-center w-full">
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <Plus className="w-4 h-4" />
                        <span className="text-xs font-semibold">Upload Invoice Receipt</span>
                      </div>
                      <span className="text-[9px] text-slate-400 mt-0.5">Drag & drop or click (image files)</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => setPurchaseImage(reader.result as string);
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  )}
                </div>

                {/* Paste URL option for Receipt */}
                {!purchaseImage.startsWith('data:') && (
                  <input
                    type="text"
                    value={purchaseImage}
                    onChange={(e) => setPurchaseImage(e.target.value)}
                    placeholder="Or paste receipt image URL..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800 text-[10px] focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Payment calculation fields */}
          <div className="space-y-4">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Payment Information</span>
            
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Total Amount (৳)</label>
                <div className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-700 font-bold text-sm h-9 flex items-center select-none">
                  ৳ {basketTotalAmount.toLocaleString()}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Paid Amount (৳)</label>
                <input
                  id="purchase_paid_input"
                  type="number"
                  min="0"
                  max={basketTotalAmount}
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(Math.min(basketTotalAmount, Number(e.target.value)))}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-1.5 text-slate-800 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Due Amount (৳)</label>
                <div className="w-full bg-rose-50 border border-rose-100 text-rose-700 font-bold text-sm px-3.5 py-2 rounded-xl h-9 flex items-center select-none">
                  ৳ {basketDueAmount.toLocaleString()}
                </div>
              </div>
            </div>

          </div>

          {/* Side Purchase Summary Box */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-3">Purchase Summary</span>
              
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Items:</span>
                  <span className="font-bold text-slate-800">{basketTotalItems}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Quantity:</span>
                  <span className="font-bold text-slate-800">{basketTotalQty}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Amount:</span>
                  <span className="font-bold text-slate-800">৳ {basketTotalAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 text-emerald-600 font-medium">Paid Amount:</span>
                  <span className="font-bold text-emerald-600">৳ {paidAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200/60 pt-2">
                  <span className="text-slate-500 text-rose-600 font-medium">Due Amount:</span>
                  <span className="font-bold text-rose-600">৳ {basketDueAmount.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Trigger buttons */}
            <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-200/60">
              <button
                id="btn_reset_purchase"
                type="button"
                onClick={handleResetForm}
                className="flex items-center justify-center gap-1 bg-white border border-slate-200 text-slate-600 text-[10px] font-bold uppercase rounded-lg py-2 hover:bg-slate-100"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Reset</span>
              </button>

              <button
                id="btn_save_purchase"
                type="button"
                onClick={handleSavePurchase}
                disabled={saving}
                className="col-span-2 flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold uppercase rounded-lg py-2 shadow-sm transition disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Save Purchase</span>
              </button>
            </div>

          </div>

        </div>

      </div>

      {/* Purchase History Ledger Section */}
      <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-emerald-600" />
              <span>Purchase History Ledger</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">View, search, edit, and manage all your historical purchase records and supplier invoices</p>
          </div>

          {/* Filters and Search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Search className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search invoice or supplier..."
                className="w-full sm:w-60 bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              {historySearch && (
                <button
                  onClick={() => setHistorySearch('')}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Status Filter */}
            <select
              value={historyStatusFilter}
              onChange={(e) => setHistoryStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-700 text-xs focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Partial">Partial</option>
              <option value="Due">Due</option>
            </select>
          </div>
        </div>

        {/* Ledger Table */}
        <div className="overflow-x-auto border border-slate-100 rounded-2xl">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-400 text-[10px] uppercase tracking-wider font-semibold">
                <th className="py-3 px-4 w-12">#</th>
                <th className="py-3 px-4">Invoice No</th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Total Amount</th>
                <th className="py-3 px-4 text-right">Paid</th>
                <th className="py-3 px-4 text-right">Due</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Method</th>
                <th className="py-3 px-4 text-center">Receipt</th>
                <th className="py-3 px-4 text-right w-36">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-xs text-slate-600">
              {filteredPurchases.map((p, idx) => {
                const supplierName = p.supplier
                  ? `${p.supplier.company || ''} (${p.supplier.name})`
                  : 'Unknown Supplier';

                return (
                  <tr key={p.id} className="hover:bg-slate-50/30">
                    <td className="py-3 px-4 text-slate-400">{idx + 1}</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">{p.invoice_no}</td>
                    <td className="py-3 px-4 font-semibold text-slate-700">{supplierName}</td>
                    <td className="py-3 px-4">{p.purchase_date}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-800 font-mono">৳ {p.total_amount.toLocaleString()}</td>
                    <td className="py-3 px-4 text-right text-emerald-600 font-semibold font-mono">৳ {p.paid_amount.toLocaleString()}</td>
                    <td className="py-3 px-4 text-right text-rose-600 font-semibold font-mono">৳ {p.due_amount.toLocaleString()}</td>
                    <td className="py-3 px-4 text-center">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wide ${
                        p.status === 'Paid'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          : p.status === 'Partial'
                          ? 'bg-amber-50 text-amber-700 border border-amber-100'
                          : 'bg-rose-50 text-rose-700 border border-rose-100'
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-[10px] font-semibold">
                        {p.payment_method}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {p.image_url ? (
                        <button
                          onClick={() => setSelectedReceipt(p.image_url || null)}
                          className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-emerald-600 transition"
                          title="View Receipt Image"
                        >
                          <ImageIcon className="w-4 h-4 mx-auto" />
                        </button>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* View Invoice */}
                        <button
                          onClick={() => onPrintInvoice('purchase', p.id)}
                          className="text-[11px] font-bold text-blue-600 hover:underline hover:text-blue-500"
                          title="View Invoice"
                        >
                          Invoice
                        </button>
                        <span className="text-slate-200 select-none">|</span>
                        {/* Download PDF */}
                        <button
                          onClick={() => onPrintInvoice('purchase', p.id, true)}
                          className="p-1 hover:bg-slate-100 rounded text-emerald-600 hover:text-emerald-500 transition"
                          title="Download PDF Invoice"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-slate-200 select-none">|</span>
                        {/* Edit Button */}
                        <button
                          onClick={() => handleEditClick(p)}
                          className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-blue-600 transition"
                          title="Edit Details"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {/* Delete Button */}
                        <button
                          onClick={() => handleDeletePurchase(p)}
                          className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-rose-600 transition"
                          title="Delete Purchase"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredPurchases.length === 0 && (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-slate-400 font-medium">
                    No purchase records found matching your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ZOOM RECEIPT MODAL */}
      {selectedReceipt && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-5 relative shadow-2xl border border-slate-100 overflow-hidden">
            <button
              onClick={() => setSelectedReceipt(null)}
              className="absolute top-4 right-4 p-2 bg-slate-100 text-slate-500 hover:text-slate-800 rounded-full transition"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-extrabold text-slate-800 text-sm mb-3">Supplier Bill Receipt Image</h3>
            <div className="flex justify-center max-h-[70vh] overflow-auto rounded-2xl border border-slate-100 bg-slate-50 p-2">
              <img
                src={selectedReceipt}
                alt="Receipt zoomed preview"
                className="max-w-full h-auto object-contain rounded-xl"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {isEditModalOpen && editingPurchase && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 relative shadow-2xl border border-slate-100 animate-scale-up max-h-[90vh] overflow-y-auto">
            
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-800 flex items-center gap-1.5">
                  <Pencil className="w-4 h-4 text-blue-600" />
                  <span>Edit Purchase Order</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Editing {editingPurchase.invoice_no}</p>
              </div>
              <button
                onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingPurchase(null);
                }}
                className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-xl transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveEdit} className="space-y-4">
              
              {/* Supplier Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Supplier *
                </label>
                <select
                  value={editForm.supplier_id}
                  onChange={(e) => setEditForm({ ...editForm, supplier_id: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  required
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.company || s.name} ({s.phone})
                    </option>
                  ))}
                </select>
              </div>

              {/* Purchase Date */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Purchase Date *
                </label>
                <input
                  type="date"
                  value={editForm.purchase_date}
                  onChange={(e) => setEditForm({ ...editForm, purchase_date: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  required
                />
              </div>

              {/* Financial calculations */}
              <div className="grid grid-cols-2 gap-4">
                {/* Total amount */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Total Amount (৳)
                  </label>
                  <input
                    type="number"
                    value={editForm.total_amount}
                    onChange={(e) => {
                      const updated = { ...editForm, total_amount: e.target.value };
                      setEditForm(handleEditFormMath(updated));
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none font-mono"
                    required
                  />
                </div>

                {/* Paid amount */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Paid Amount (৳)
                  </label>
                  <input
                    type="number"
                    value={editForm.paid_amount}
                    onChange={(e) => {
                      const updated = { ...editForm, paid_amount: e.target.value };
                      setEditForm(handleEditFormMath(updated));
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none font-mono"
                    required
                  />
                </div>
              </div>

              {/* Due amount and status indicator */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Dues Remaining (৳)
                  </label>
                  <div className="w-full bg-slate-100 border border-slate-200 text-slate-600 font-bold font-mono text-sm px-3 py-2 rounded-xl h-9 flex items-center select-none">
                    ৳ {editForm.due_amount?.toLocaleString() || '0'}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Payment Status
                  </label>
                  <div className={`w-full font-bold uppercase tracking-wider text-[10px] px-3 py-2 rounded-xl h-9 flex items-center select-none border ${
                    editForm.status === 'Paid'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                      : editForm.status === 'Partial'
                      ? 'bg-amber-50 text-amber-700 border-amber-100'
                      : 'bg-rose-50 text-rose-700 border-rose-100'
                  }`}>
                    {editForm.status || 'Due'}
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Payment Method *
                </label>
                <select
                  value={editForm.payment_method}
                  onChange={(e) => setEditForm({ ...editForm, payment_method: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Bkash">Bkash</option>
                  <option value="Nagad">Nagad</option>
                </select>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                  Notes
                </label>
                <textarea
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  rows={2}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              {/* Receipt URL / Link */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                  Receipt Image URL
                </label>
                <input
                  type="text"
                  value={editForm.image_url}
                  onChange={(e) => setEditForm({ ...editForm, image_url: e.target.value })}
                  placeholder="https://example.com/receipt.jpg"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              {editError && (
                <div className="flex items-center gap-1.5 text-rose-600 text-xs font-semibold bg-rose-50 border border-rose-100 p-3 rounded-xl">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingPurchase(null);
                  }}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-md shadow-blue-200/50 transition disabled:opacity-50"
                >
                  {editSubmitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>Save Changes</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
