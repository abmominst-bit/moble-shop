import React, { useState, useEffect } from 'react';
import {
  History,
  Search,
  ArrowRightLeft,
  Loader2,
  AlertCircle,
  Image as ImageIcon,
  X,
  Download,
  Pencil,
  Trash2,
  Calendar,
  Layers,
  DollarSign,
  User,
  Tag,
  Info
} from 'lucide-react';
import {
  fetchAllTransactions,
  fetchCustomers,
  fetchSuppliers,
  fetchSales,
  fetchPurchases,
  fetchExpenses,
  fetchIncome,
  deleteSale,
  deletePurchase,
  deleteExpense,
  deleteIncome,
  updateSale,
  updatePurchase,
  updateExpense,
  updateIncome
} from '../lib/db';
import { Transaction, Customer, Supplier } from '../types';

interface HistoryViewProps {
  onViewInvoice: (invoiceType: 'purchase' | 'sale', id: string, autoDownload?: boolean) => void;
}

export default function HistoryView({ onViewInvoice }: HistoryViewProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(null);

  // States for Editing
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [editForm, setEditForm] = useState<any>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchAllTransactions();
      setTransactions(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredTransactions = transactions.filter((t) => {
    const matchesSearch =
      t.reference_no.toLowerCase().includes(search.toLowerCase()) ||
      t.party_name.toLowerCase().includes(search.toLowerCase());
    
    const matchesType = typeFilter === 'All' || t.type === typeFilter;

    return matchesSearch && matchesType;
  });

  const handleEditClick = async (t: Transaction) => {
    setEditingTransaction(t);
    setError('');
    
    try {
      // Lazy load customers and suppliers
      if (customers.length === 0) {
        const custs = await fetchCustomers();
        setCustomers(custs);
      }
      if (suppliers.length === 0) {
        const sups = await fetchSuppliers();
        setSuppliers(sups);
      }

      // Fetch transaction details
      if (t.type === 'Expense') {
        const allExpenses = await fetchExpenses();
        const found = allExpenses.find((e) => e.id === t.id);
        if (found) {
          setEditForm({
            title: found.title,
            category: found.category,
            amount: found.amount,
            date: found.date,
            description: found.description || '',
          });
        }
      } else if (t.type === 'Income') {
        const allIncome = await fetchIncome();
        const found = allIncome.find((i) => i.id === t.id);
        if (found) {
          setEditForm({
            title: found.title,
            category: found.category,
            amount: found.amount,
            date: found.date,
            description: found.description || '',
          });
        }
      } else if (t.type === 'Sale') {
        const allSales = await fetchSales();
        const found = allSales.find((s) => s.id === t.id);
        if (found) {
          setEditForm({
            customer_id: found.customer_id,
            sale_date: found.sale_date,
            payment_method: found.payment_method,
            status: found.status,
            total_amount: found.total_amount,
            paid_amount: found.paid_amount,
            due_amount: found.due_amount,
            notes: found.notes || '',
          });
        }
      } else if (t.type === 'Purchase') {
        const allPurchases = await fetchPurchases();
        const found = allPurchases.find((p) => p.id === t.id);
        if (found) {
          setEditForm({
            supplier_id: found.supplier_id,
            purchase_date: found.purchase_date,
            payment_method: found.payment_method,
            status: found.status,
            total_amount: found.total_amount,
            paid_amount: found.paid_amount,
            due_amount: found.due_amount,
            notes: found.notes || '',
          });
        }
      }
      setIsEditModalOpen(true);
    } catch (err: any) {
      alert('Failed to load transaction details: ' + (err.message || err));
    }
  };

  const handleSalePurchaseMath = (updatedForm: any) => {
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

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTransaction) return;

    setSubmitting(true);
    setError('');

    try {
      if (editingTransaction.type === 'Expense') {
        await updateExpense(editingTransaction.id, {
          title: editForm.title,
          category: editForm.category,
          amount: Number(editForm.amount),
          date: editForm.date,
          description: editForm.description,
        });
      } else if (editingTransaction.type === 'Income') {
        await updateIncome(editingTransaction.id, {
          title: editForm.title,
          category: editForm.category,
          amount: Number(editForm.amount),
          date: editForm.date,
          description: editForm.description,
        });
      } else if (editingTransaction.type === 'Sale') {
        await updateSale(editingTransaction.id, {
          customer_id: editForm.customer_id,
          sale_date: editForm.sale_date,
          payment_method: editForm.payment_method,
          status: editForm.status,
          total_amount: Number(editForm.total_amount),
          paid_amount: Number(editForm.paid_amount),
          due_amount: Number(editForm.due_amount),
          notes: editForm.notes,
        });
      } else if (editingTransaction.type === 'Purchase') {
        await updatePurchase(editingTransaction.id, {
          supplier_id: editForm.supplier_id,
          purchase_date: editForm.purchase_date,
          payment_method: editForm.payment_method,
          status: editForm.status,
          total_amount: Number(editForm.total_amount),
          paid_amount: Number(editForm.paid_amount),
          due_amount: Number(editForm.due_amount),
          notes: editForm.notes,
        });
      }

      setIsEditModalOpen(false);
      setEditingTransaction(null);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to update transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClick = async (t: Transaction) => {
    const confirmMsg = `Are you sure you want to permanently delete this ${t.type} transaction (${t.reference_no})?\n\nThis will also restore any product stock counts affected by this transaction.`;
    if (!window.confirm(confirmMsg)) return;

    try {
      setLoading(true);
      if (t.type === 'Sale') {
        await deleteSale(t.id);
      } else if (t.type === 'Purchase') {
        await deletePurchase(t.id);
      } else if (t.type === 'Expense') {
        await deleteExpense(t.id);
      } else if (t.type === 'Income') {
        await deleteIncome(t.id);
      }
      
      await loadData();
    } catch (err: any) {
      alert('Failed to delete transaction: ' + (err.message || err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Search and filter bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-100 p-4 rounded-2xl shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          
          <div className="relative max-w-xs w-full">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <input
              id="history_search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference or ledger..."
              className="w-full bg-slate-50 border border-slate-200 focus:bg-white pl-9 pr-4 py-2 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-800"
            />
          </div>

          <select
            id="history_type_filter"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-xs font-semibold px-3 py-2 rounded-xl text-slate-600 focus:outline-none"
          >
            <option value="All">All Transactions</option>
            <option value="Sale">Sales Ledger</option>
            <option value="Purchase">Purchase Orders</option>
            <option value="Expense">Expenses</option>
            <option value="Income">Other Revenues</option>
          </select>

        </div>

        <div className="text-xs font-bold text-slate-400">
          Showing {filteredTransactions.length} records
        </div>
      </div>

      {/* Transactions list card */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed border-slate-100 rounded-xl">
            <ArrowRightLeft className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-600">No transactions recorded</h3>
            <p className="text-xs text-slate-400 mt-1">Transactions will show up here as you record sales, purchases, or expenses.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-xs uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">Transaction Ref</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Ledger / Party</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm text-slate-600">
                {filteredTransactions.map((t) => (
                  <tr key={t.id + '-' + t.type} className="hover:bg-slate-50/50 transition">
                    <td className="py-3.5 px-4 font-bold text-slate-800 font-mono text-xs">{t.reference_no}</td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                        t.type === 'Sale'
                          ? 'bg-blue-50 text-blue-600'
                          : t.type === 'Purchase'
                          ? 'bg-emerald-50 text-emerald-600'
                          : t.type === 'Expense'
                          ? 'bg-rose-50 text-rose-600'
                          : 'bg-teal-50 text-teal-600'
                      }`}>
                        {t.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-500">{t.date}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">{t.party_name}</td>
                    <td className={`py-3.5 px-4 text-right font-bold font-mono ${
                      t.type === 'Sale' || t.type === 'Income' ? 'text-emerald-600' : 'text-rose-600'
                    }`}>
                      {t.type === 'Sale' || t.type === 'Income' ? '+' : '-'} ৳ {t.amount.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                        t.status === 'Paid'
                          ? 'text-emerald-600 bg-emerald-50'
                          : t.status === 'Partial'
                          ? 'text-amber-600 bg-amber-50'
                          : 'text-rose-600 bg-rose-50'
                      }`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2.5 font-medium">
                        
                        {/* Edit Button */}
                        <button
                          onClick={() => handleEditClick(t)}
                          className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-blue-600 transition"
                          title="Edit Details"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete Button */}
                        <button
                          onClick={() => handleDeleteClick(t)}
                          className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-rose-600 transition"
                          title="Delete Transaction"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                        <span className="text-slate-200 select-none">|</span>

                        {t.image_url && (
                          <button
                            onClick={() => setSelectedReceipt(t.image_url || null)}
                            className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-emerald-600 transition"
                            title="View Attached Receipt"
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {(t.type === 'Sale' || t.type === 'Purchase') ? (
                          <div className="flex items-center gap-2">
                            <button
                              id={`btn_view_invoice_hist_${t.id}`}
                              onClick={() => onViewInvoice(t.type.toLowerCase() as any, t.id)}
                              className="text-xs font-bold text-blue-600 hover:underline hover:text-blue-500 transition"
                            >
                              Invoice
                            </button>
                            <span className="text-slate-200 select-none">|</span>
                            <button
                              id={`btn_download_invoice_hist_${t.id}`}
                              onClick={() => onViewInvoice(t.type.toLowerCase() as any, t.id, true)}
                              className="text-xs font-bold text-emerald-600 hover:underline flex items-center gap-0.5 hover:text-emerald-500 transition"
                              title="Download PDF directly"
                            >
                              <Download className="w-3 h-3 shrink-0" />
                              <span>PDF</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-300 select-none font-medium">N/A</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dynamic Edit Transaction Modal */}
      {isEditModalOpen && editingTransaction && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl w-full max-w-lg border border-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                  <Pencil className="w-4 h-4 text-blue-600" />
                  <span>Edit {editingTransaction.type} Record</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">Reference No: {editingTransaction.reference_no}</p>
              </div>
              <button
                id="close_edit_history_modal"
                onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingTransaction(null);
                }}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error Banner */}
            {error && (
              <div className="px-6 pt-4">
                <div className="flex items-center gap-2 bg-rose-50 border border-rose-100 text-rose-700 p-3.5 rounded-xl text-xs font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              </div>
            )}

            {/* Scrollable Modal Content */}
            <form onSubmit={handleSaveEdit} className="overflow-y-auto p-6 space-y-4 flex-1">
              
              {/* Conditional Edit Form for Sale */}
              {editingTransaction.type === 'Sale' && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-400" />
                        <span>Customer *</span>
                      </label>
                      <select
                        value={editForm.customer_id || ''}
                        onChange={(e) => setEditForm({ ...editForm, customer_id: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3 py-2.5 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        required
                      >
                        <option value="">Walk-in / Select Customer</option>
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>{c.name} {c.phone ? `(${c.phone})` : ''}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>Sale Date *</span>
                      </label>
                      <input
                        type="date"
                        value={editForm.sale_date || ''}
                        onChange={(e) => setEditForm({ ...editForm, sale_date: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                        Total Amount (৳) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={editForm.total_amount || 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setEditForm(handleSalePurchaseMath({ ...editForm, total_amount: val }));
                        }}
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                        Cash Paid (৳) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={editForm.paid_amount || 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setEditForm(handleSalePurchaseMath({ ...editForm, paid_amount: val }));
                        }}
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                        Due Balance (৳)
                      </label>
                      <input
                        type="number"
                        value={editForm.due_amount || 0}
                        disabled
                        className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-slate-500 text-sm focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                        Payment Method *
                      </label>
                      <select
                        value={editForm.payment_method || 'Cash'}
                        onChange={(e) => setEditForm({ ...editForm, payment_method: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3 py-2.5 text-slate-800 text-sm focus:outline-none"
                      >
                        <option value="Cash">Cash</option>
                        <option value="bKash">bKash</option>
                        <option value="Nagad">Nagad</option>
                        <option value="Rocket">Rocket</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Card">Card</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                        Payment Status
                      </label>
                      <span className={`inline-flex items-center mt-2.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                        editForm.status === 'Paid'
                          ? 'bg-emerald-50 text-emerald-600'
                          : editForm.status === 'Partial'
                          ? 'bg-amber-50 text-amber-600'
                          : 'bg-rose-50 text-rose-600'
                      }`}>
                        {editForm.status}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                      Notes
                    </label>
                    <textarea
                      value={editForm.notes || ''}
                      onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                      placeholder="Special instructions or comments..."
                      rows={2}
                      className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </>
              )}

              {/* Conditional Edit Form for Purchase */}
              {editingTransaction.type === 'Purchase' && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-400" />
                        <span>Supplier *</span>
                      </label>
                      <select
                        value={editForm.supplier_id || ''}
                        onChange={(e) => setEditForm({ ...editForm, supplier_id: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3 py-2.5 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        required
                      >
                        <option value="">Select Supplier</option>
                        {suppliers.map((s) => (
                          <option key={s.id} value={s.id}>{s.company} ({s.name})</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>Purchase Date *</span>
                      </label>
                      <input
                        type="date"
                        value={editForm.purchase_date || ''}
                        onChange={(e) => setEditForm({ ...editForm, purchase_date: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                        Total Cost (৳) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={editForm.total_amount || 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setEditForm(handleSalePurchaseMath({ ...editForm, total_amount: val }));
                        }}
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                        Amount Paid (৳) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={editForm.paid_amount || 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setEditForm(handleSalePurchaseMath({ ...editForm, paid_amount: val }));
                        }}
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                        Remaining Due (৳)
                      </label>
                      <input
                        type="number"
                        value={editForm.due_amount || 0}
                        disabled
                        className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-slate-500 text-sm focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                        Payment Method *
                      </label>
                      <select
                        value={editForm.payment_method || 'Cash'}
                        onChange={(e) => setEditForm({ ...editForm, payment_method: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3 py-2.5 text-slate-800 text-sm focus:outline-none"
                      >
                        <option value="Cash">Cash</option>
                        <option value="bKash">bKash</option>
                        <option value="Nagad">Nagad</option>
                        <option value="Rocket">Rocket</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Card">Card</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                        Payment Status
                      </label>
                      <span className={`inline-flex items-center mt-2.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                        editForm.status === 'Paid'
                          ? 'bg-emerald-50 text-emerald-600'
                          : editForm.status === 'Partial'
                          ? 'bg-amber-50 text-amber-600'
                          : 'bg-rose-50 text-rose-600'
                      }`}>
                        {editForm.status}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                      Notes
                    </label>
                    <textarea
                      value={editForm.notes || ''}
                      onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                      placeholder="Special instructions or comments..."
                      rows={2}
                      className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </>
              )}

              {/* Conditional Edit Form for Expense & Income */}
              {(editingTransaction.type === 'Expense' || editingTransaction.type === 'Income') && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                      <Tag className="w-3 h-3 text-slate-400" />
                      <span>Title *</span>
                    </label>
                    <input
                      type="text"
                      value={editForm.title || ''}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                      placeholder="e.g. Utility Bills, Rent, Daily Breakfast"
                      className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                        Category *
                      </label>
                      <input
                        type="text"
                        value={editForm.category || ''}
                        onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                        placeholder="e.g. Utilities, Food, Marketing"
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>Date *</span>
                      </label>
                      <input
                        type="date"
                        value={editForm.date || ''}
                        onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                      <DollarSign className="w-3 h-3 text-slate-400" />
                      <span>Amount (৳) *</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={editForm.amount || 0}
                      onChange={(e) => setEditForm({ ...editForm, amount: Number(e.target.value) })}
                      className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                      <Info className="w-3 h-3 text-slate-400" />
                      <span>Description</span>
                    </label>
                    <textarea
                      value={editForm.description || ''}
                      onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                      placeholder="Provide additional details..."
                      rows={3}
                      className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </>
              )}

              {/* Modal Footer Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3 bg-white">
                <button
                  type="button"
                  id="btn_cancel_history_edit"
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingTransaction(null);
                  }}
                  className="bg-slate-50 hover:bg-slate-100 text-slate-500 font-bold py-2.5 px-5 rounded-xl text-sm transition"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  id="btn_save_history_edit"
                  className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 px-6 rounded-xl text-sm transition shadow-md shadow-blue-500/15 flex items-center gap-2"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Zoom Receipt Preview Modal */}
      {selectedReceipt && (
        <div
          className="fixed inset-0 bg-slate-900/80 z-50 flex items-center justify-center p-4 backdrop-blur-md cursor-zoom-out animate-fade-in"
          onClick={() => setSelectedReceipt(null)}
        >
          <div className="relative max-w-3xl max-h-[85vh] overflow-hidden rounded-2xl bg-white border border-slate-800 p-2 shadow-2xl">
            <button
              onClick={() => setSelectedReceipt(null)}
              className="absolute top-4 right-4 bg-slate-900/60 hover:bg-slate-900/80 text-white p-1.5 rounded-full backdrop-blur transition"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={selectedReceipt}
              alt="Zoomed transaction receipt preview"
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[80vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}

    </div>
  );
}
