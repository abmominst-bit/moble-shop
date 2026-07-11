import { useState, useEffect } from 'react';
import {
  TrendingUp,
  Users,
  Smartphone,
  Plus,
  Trash2,
  FileText,
  Save,
  Printer,
  RefreshCw,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { fetchCustomers, fetchProducts, addSale, fetchSales } from '../lib/db';
import { Customer, Product, Sale, SaleItem } from '../types';

interface SalesViewProps {
  onPrintInvoice: (invoiceType: 'purchase' | 'sale', id: string) => void;
}

const generateNextSaleInvoiceNo = (salesList: Sale[]) => {
  let maxNum = 0;
  salesList.forEach((s) => {
    if (s.invoice_no && s.invoice_no.startsWith('INV-MNK-')) {
      const numStr = s.invoice_no.substring(8);
      const num = parseInt(numStr, 10);
      if (!isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  });
  const nextNum = maxNum > 0 ? maxNum + 1 : salesList.length + 1;
  return `INV-MNK-${String(nextNum).padStart(3, '0')}`;
};

export default function SalesView({ onPrintInvoice }: SalesViewProps) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [allSales, setAllSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // Main Form fields
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [invoiceNo, setInvoiceNo] = useState('');
  const [saleDate, setSaleDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentStatus, setPaymentStatus] = useState<'Paid' | 'Due' | 'Partial'>('Paid');
  const [notes, setNotes] = useState('');
  const [paidAmount, setPaidAmount] = useState(0);

  // Item field selection
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [itemQty, setItemQty] = useState(1);
  const [itemSalePrice, setItemSalePrice] = useState(0);

  // Added Sales Items list (Basket before DB commit)
  const [saleItems, setSaleItems] = useState<Omit<SaleItem, 'id' | 'sale_id'>[]>([]);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [c, p, s] = await Promise.all([fetchCustomers(), fetchProducts(), fetchSales()]);
        setCustomers(c);
        setProducts(p);
        setAllSales(s);

        // Auto-select first customer and product
        if (c.length > 0) setSelectedCustomerId(c[0].id);
        if (p.length > 0) {
          setSelectedProductId(p[0].id);
          setSelectedProduct(p[0]);
          setItemSalePrice(Number(p[0].sale_price));
        }

        // Set default invoice no
        setInvoiceNo(generateNextSaleInvoiceNo(s));
        setSaleDate(new Date().toISOString().split('T')[0]);
      } catch (err) {
        console.error('Error loading sales module data:', err);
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
    if (selectedProduct.stock < itemQty) {
      setMessage({
        text: `Insufficient stock! Only ${selectedProduct.stock} items remaining for ${selectedProduct.name}.`,
        type: 'error'
      });
      return;
    }

    const total = itemQty * itemSalePrice;

    // Add item to local basket list
    const newItem: Omit<SaleItem, 'id' | 'sale_id'> = {
      product_id: selectedProductId,
      qty: itemQty,
      sale_price: itemSalePrice,
      total,
      product: selectedProduct
    };

    setSaleItems([...saleItems, newItem]);
    setMessage({ text: 'Product added to invoice sales list.', type: 'success' });
  };

  // Remove item from basket
  const handleRemoveItem = (index: number) => {
    setSaleItems(saleItems.filter((_, idx) => idx !== index));
  };

  // Reset module form
  const handleResetForm = (updatedSales?: Sale[]) => {
    setSaleItems([]);
    const listToUse = updatedSales || allSales;
    setInvoiceNo(generateNextSaleInvoiceNo(listToUse));
    setNotes('');
    setPaidAmount(0);
    setMessage({ text: '', type: '' });
  };

  // Save the entire sales invoice to Supabase
  const handleSaveSale = async () => {
    if (!selectedCustomerId) {
      setMessage({ text: 'Please select a customer first.', type: 'error' });
      return;
    }
    if (saleItems.length === 0) {
      setMessage({ text: 'Please add at least one mobile item to complete the invoice.', type: 'error' });
      return;
    }

    setSaving(true);
    setMessage({ text: '', type: '' });

    const totalAmount = saleItems.reduce((sum, item) => sum + item.total, 0);
    const dueAmount = Math.max(0, totalAmount - paidAmount);

    const salePayload = {
      invoice_no: invoiceNo,
      customer_id: selectedCustomerId,
      sale_date: saleDate,
      payment_method: paymentMethod,
      status: paymentStatus,
      notes,
      total_amount: totalAmount,
      paid_amount: paidAmount,
      due_amount: dueAmount
    };

    try {
      const result = await addSale(salePayload, saleItems);
      if (result) {
        setMessage({ text: 'Sales invoice created and stock levels decremented successfully!', type: 'success' });
        
        // Show printable invoice instantly!
        setTimeout(() => {
          onPrintInvoice('sale', result.id);
        }, 1000);

        // Fetch fresh sales list to update KPI counters and next invoice number sequence
        const s = await fetchSales();
        setAllSales(s);

        handleResetForm(s);
      }
    } catch (err: any) {
      setMessage({ text: err.message || 'Error processing sales transaction.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  // Calculations for current basket
  const basketTotalItems = saleItems.length;
  const basketTotalQty = saleItems.reduce((sum, item) => sum + item.qty, 0);
  const basketTotalAmount = saleItems.reduce((sum, item) => sum + item.total, 0);
  const basketDueAmount = Math.max(0, basketTotalAmount - paidAmount);

  // KPI Calculations from DB
  const totalSalesVal = allSales.reduce((sum, s) => sum + Number(s.total_amount), 0);
  const totalPaidVal = allSales.reduce((sum, s) => sum + Number(s.paid_amount), 0);
  const totalDueVal = allSales.reduce((sum, s) => sum + Number(s.due_amount), 0);
  const totalCustomersCount = customers.length;

  return (
    <div className="space-y-6">
      
      {/* Top statistics summary bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        
        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm">
          <div className="w-9 h-9 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-3">
            <TrendingUp className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Sales</span>
          <h3 className="text-base font-bold text-slate-800 mt-1">৳ {totalSalesVal.toLocaleString() || '250,000'}</h3>
          <span className="text-[9px] text-slate-400 block mt-0.5">This Month</span>
        </div>

        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm">
          <div className="w-9 h-9 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mb-3">
            <TrendingUp className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Paid</span>
          <h3 className="text-base font-bold text-slate-800 mt-1">৳ {totalPaidVal.toLocaleString() || '230,000'}</h3>
          <span className="text-[9px] text-slate-400 block mt-0.5">This Month</span>
        </div>

        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm">
          <div className="w-9 h-9 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center mb-3">
            <TrendingUp className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Due Amount</span>
          <h3 className="text-base font-bold text-slate-800 mt-1">৳ {totalDueVal.toLocaleString() || '20,000'}</h3>
          <span className="text-[9px] text-slate-400 block mt-0.5">This Month</span>
        </div>

        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm">
          <div className="w-9 h-9 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-3">
            <FileText className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Sales Count</span>
          <h3 className="text-base font-bold text-slate-800 mt-1">{allSales.length || '15'}</h3>
          <span className="text-[9px] text-slate-400 block mt-0.5">This Month</span>
        </div>

        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm">
          <div className="w-9 h-9 bg-teal-50 text-teal-600 rounded-xl flex items-center justify-center mb-3">
            <Users className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Active Customers</span>
          <h3 className="text-base font-bold text-slate-800 mt-1">{totalCustomersCount || '132'}</h3>
          <span className="text-[9px] text-slate-400 block mt-0.5">This Month</span>
        </div>

      </div>

      {/* Main Sale Details Form */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-6">
        
        <div className="border-b border-slate-100 pb-4">
          <h2 className="font-bold text-slate-800 text-base">Sales Details</h2>
          <p className="text-xs text-slate-400">Process outgoing customer invoice and checkout parameters</p>
        </div>

        {/* Form Inputs (Customer, Invoice No, Sale Date, Payment Method, Status) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          
          {/* Customer Select */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Customer *
            </label>
            <select
              id="sale_customer"
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.phone || 'No phone'})</option>
              ))}
              {customers.length === 0 && (
                <option value="">No customers - Add in Customers tab</option>
              )}
            </select>
          </div>

          {/* Invoice No */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Invoice No *
            </label>
            <input
              id="sale_invoice"
              type="text"
              value={invoiceNo}
              onChange={(e) => setInvoiceNo(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-mono"
            />
          </div>

          {/* Sale Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Sale Date *
            </label>
            <input
              id="sale_date"
              type="date"
              value={saleDate}
              onChange={(e) => setSaleDate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none"
            />
          </div>

          {/* Payment Method */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
              Payment Method *
            </label>
            <select
              id="sale_payment_method"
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
              id="sale_status"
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

        {/* Product Spec Row (Product Selection, Stock limits, pricing and Add to List) */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-4">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Sell Product Item</span>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            
            {/* Product selection */}
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Product *</label>
              <select
                id="sale_select_product"
                value={selectedProductId}
                onChange={(e) => handleProductChange(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-sm"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id} disabled={p.stock <= 0}>
                    {p.name} (SKU: {p.sku}) - {p.stock} In Stock
                  </option>
                ))}
                {products.length === 0 && (
                  <option value="">No products - Add in Products tab</option>
                )}
              </select>
            </div>

            {/* Spec RAM ROM (Read-only view) */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Specs (RAM/ROM)</label>
              <div className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-slate-500 text-xs font-semibold font-mono h-9 flex items-center select-none">
                {selectedProduct ? `${selectedProduct.ram} / ${selectedProduct.rom}` : '-'}
              </div>
            </div>

            {/* Stock Count (Read-only view) */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">In Stock</label>
              <div className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-slate-500 text-xs font-bold h-9 flex items-center select-none">
                {selectedProduct ? `${selectedProduct.stock} items` : '-'}
              </div>
            </div>

            {/* Sale price */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Sale Price (৳) *</label>
              <input
                id="sale_price_input"
                type="number"
                min="0"
                value={itemSalePrice}
                onChange={(e) => setItemSalePrice(Number(e.target.value))}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 text-sm"
              />
            </div>

            {/* Quantity */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Quantity *</label>
              <input
                id="sale_qty_input"
                type="number"
                min="1"
                max={selectedProduct?.stock || 1}
                value={itemQty}
                onChange={(e) => setItemQty(Math.max(1, Number(e.target.value)))}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 text-sm"
              />
            </div>

            <div className="lg:col-span-4 flex items-center justify-end">
              <span className="text-xs text-slate-400 font-semibold font-mono">
                Subtotal: ৳ {(itemQty * itemSalePrice).toLocaleString()}
              </span>
            </div>

            {/* Action Button for adding */}
            <div className="flex items-end">
              <button
                id="btn_add_sale_item"
                type="button"
                onClick={handleAddItemToList}
                className="w-full h-9 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to Invoice</span>
              </button>
            </div>

          </div>

        </div>

        {/* Message Banner */}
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
                <th className="py-2.5 px-4 text-center">Qty</th>
                <th className="py-2.5 px-4 text-right">Sale Price</th>
                <th className="py-2.5 px-4 text-right">Total</th>
                <th className="py-2.5 px-4 text-right w-16">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-xs text-slate-600">
              {saleItems.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50/30">
                  <td className="py-2 px-4 text-slate-400">{idx + 1}</td>
                  <td className="py-2 px-4 font-bold text-slate-800">{item.product?.name}</td>
                  <td className="py-2 px-4">{item.product?.brand}</td>
                  <td className="py-2 px-4 font-mono">{item.product?.ram} / {item.product?.rom}</td>
                  <td className="py-2 px-4 text-center font-semibold">{item.qty}</td>
                  <td className="py-2 px-4 text-right">৳ {item.sale_price.toLocaleString()}</td>
                  <td className="py-2 px-4 text-right font-bold text-slate-800">৳ {item.total.toLocaleString()}</td>
                  <td className="py-2 px-4 text-right">
                    <button
                      id={`btn_delete_sale_basket_item_${idx}`}
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="p-1 hover:bg-slate-100 rounded text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}

              {saleItems.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No items added to sales invoice. Pick products and click "Add to Invoice".
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom Payment Info, Sales Summary and checkout triggers */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-100">
          
          {/* Notes column */}
          <div className="space-y-4">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Additional Information</span>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Notes / Terms</label>
              <textarea
                id="sale_notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Enter invoice terms, warranty details, or remarks..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          {/* Payment calculation fields */}
          <div className="space-y-4">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Receipt Details</span>
            
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Invoice Total Amount (৳)</label>
                <div className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-700 font-bold text-sm h-9 flex items-center select-none font-mono">
                  ৳ {basketTotalAmount.toLocaleString()}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Paid Amount (৳)</label>
                <input
                  id="sale_paid_input"
                  type="number"
                  min="0"
                  max={basketTotalAmount}
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(Math.min(basketTotalAmount, Number(e.target.value)))}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-1.5 text-slate-800 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Remaining Dues (৳)</label>
                <div className="w-full bg-rose-50 border border-rose-100 text-rose-700 font-bold text-sm px-3.5 py-2 rounded-xl h-9 flex items-center select-none font-mono">
                  ৳ {basketDueAmount.toLocaleString()}
                </div>
              </div>
            </div>

          </div>

          {/* Side Checkout Summary Box */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-3">Sales Summary</span>
              
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Items:</span>
                  <span className="font-bold text-slate-800">{basketTotalItems}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Quantity:</span>
                  <span className="font-bold text-slate-800">{basketTotalQty}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200/50 pt-2">
                  <span className="text-slate-500">Subtotal:</span>
                  <span className="font-bold text-slate-800">৳ {basketTotalAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 text-emerald-600 font-medium">Customer Paid:</span>
                  <span className="font-bold text-emerald-600 font-mono">৳ {paidAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2">
                  <span className="text-slate-500 text-rose-600 font-medium">Customer Due:</span>
                  <span className="font-bold text-rose-600 font-mono">৳ {basketDueAmount.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Trigger buttons */}
            <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-200">
              <button
                id="btn_reset_sale"
                type="button"
                onClick={handleResetForm}
                className="flex items-center justify-center gap-1 bg-white border border-slate-200 text-slate-600 text-[10px] font-bold uppercase rounded-lg py-2 hover:bg-slate-100"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Reset</span>
              </button>

              <button
                id="btn_save_sale"
                type="button"
                onClick={handleSaveSale}
                disabled={saving}
                className="col-span-2 flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold uppercase rounded-lg py-2 shadow-sm transition disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>Save and Checkout</span>
              </button>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
