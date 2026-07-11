import React, { useState, useEffect } from 'react';
import { DollarSign, Plus, Search, Edit2, Trash2, Loader2, AlertCircle, X } from 'lucide-react';
import { fetchIncome, addIncome, updateIncome, deleteIncome } from '../lib/db';
import { Income } from '../types';

export default function IncomeView() {
  const [income, setIncome] = useState<Income[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal Control
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState<Income | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Form Fields
  const [formData, setFormData] = useState({
    title: '',
    category: 'Device Repair',
    amount: 0,
    date: '',
    description: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchIncome();
      setIncome(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddModal = () => {
    setEditingIncome(null);
    setFormData({
      title: '',
      category: 'Device Repair',
      amount: 0,
      date: new Date().toISOString().split('T')[0],
      description: ''
    });
    setError('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: Income) => {
    setEditingIncome(item);
    setFormData({
      title: item.title,
      category: item.category,
      amount: Number(item.amount),
      date: item.date,
      description: item.description || ''
    });
    setError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || formData.amount <= 0) {
      setError('Title and a valid positive amount are required.');
      return;
    }
    setSubmitting(true);
    setError('');

    try {
      if (editingIncome) {
        await updateIncome(editingIncome.id, formData);
      } else {
        await addIncome(formData);
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to save income log.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this income record?')) return;
    try {
      await deleteIncome(id);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete income.');
    }
  };

  const filteredIncome = income.filter((i) => {
    return (
      i.title.toLowerCase().includes(search.toLowerCase()) ||
      i.category.toLowerCase().includes(search.toLowerCase())
    );
  });

  const totalIncomeSum = filteredIncome.reduce((sum, i) => sum + Number(i.amount), 0);

  return (
    <div className="space-y-6">
      
      {/* Search and Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-100 p-4 rounded-2xl shadow-sm">
        <div className="flex items-center gap-3">
          <div className="relative max-w-xs w-full">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <input
              id="income_search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search income logs..."
              className="w-full bg-slate-50 border border-slate-200 focus:bg-white pl-9 pr-4 py-2 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-800"
            />
          </div>
          <div className="hidden sm:block text-xs font-bold text-slate-400 bg-slate-50 px-3 py-2 rounded-xl">
            Total Income: <span className="text-emerald-600 font-mono">৳ {totalIncomeSum.toLocaleString()}</span>
          </div>
        </div>

        <button
          id="btn_add_income"
          onClick={openAddModal}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-medium py-2 px-4 rounded-xl text-sm transition shadow-md shadow-blue-500/10"
        >
          <Plus className="w-4 h-4" />
          <span>Add Other Income</span>
        </button>
      </div>

      {/* Income Grid Table */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        ) : filteredIncome.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed border-slate-100 rounded-xl">
            <DollarSign className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-600">No other income logged</h3>
            <p className="text-xs text-slate-400 mt-1">Log secondary revenue channels such as hardware servicing, software repairs, commission recharge, etc.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-xs uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">Revenue Channel</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm text-slate-600">
                {filteredIncome.map((i) => (
                  <tr key={i.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3.5 px-4 font-bold text-slate-800">{i.title}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-500">{i.category}</td>
                    <td className="py-3.5 px-4 font-mono text-xs">{i.date}</td>
                    <td className="py-3.5 px-4 text-right font-bold text-emerald-600 font-mono">
                      ৳ {Number(i.amount).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 text-xs max-w-xs truncate">{i.description || '-'}</td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          id={`btn_edit_income_${i.id}`}
                          onClick={() => openEditModal(i)}
                          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-blue-600 transition"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          id={`btn_delete_income_${i.id}`}
                          onClick={() => handleDelete(i.id)}
                          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-rose-600 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Income Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md border border-slate-100 shadow-2xl overflow-hidden flex flex-col">
            
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-bold text-slate-800 text-lg">
                {editingIncome ? 'Edit Income Record' : 'Record Other Shop Income'}
              </h2>
              <button
                id="close_income_modal"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Revenue Title / Client *
                </label>
                <input
                  id="form_income_title"
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. iPhone Screen Replacement, Flexiload commission"
                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Category *
                </label>
                <select
                  id="form_income_category"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 text-sm focus:outline-none"
                >
                  <option value="Device Repair">Device Repair Services</option>
                  <option value="Software Flash">OS / Software Flashing</option>
                  <option value="Commission Recharge">Mobile Recharge Commission</option>
                  <option value="Sim Card Sales">SIM Card Purchases</option>
                  <option value="Accessories">Extra Accessories</option>
                  <option value="Others">Others</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Amount Received (৳) *
                  </label>
                  <input
                    id="form_income_amount"
                    type="number"
                    min="1"
                    required
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Date *
                  </label>
                  <input
                    id="form_income_date"
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-1.5 text-slate-800 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Description / Service Details
                </label>
                <textarea
                  id="form_income_desc"
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Additional servicing warranty, hardware components swapped, remarks..."
                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl p-3 text-slate-800 text-xs focus:outline-none"
                />
              </div>

              {error && (
                <div className="flex items-start gap-2 text-rose-500 text-xs bg-rose-50 p-3 rounded-xl border border-rose-100">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  id="btn_cancel_income"
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-sm font-semibold hover:bg-slate-200 transition"
                >
                  Cancel
                </button>
                <button
                  id="btn_save_income"
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-semibold transition shadow-md shadow-blue-500/10 flex items-center gap-1.5"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Log Revenue</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
