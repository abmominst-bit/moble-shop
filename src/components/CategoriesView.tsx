import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Tag, Loader2, AlertCircle } from 'lucide-react';
import { fetchCategories, addCategory, updateCategory, deleteCategory } from '../lib/db';
import { Category } from '../types';

export default function CategoriesView() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadCategories = async () => {
    setLoading(true);
    try {
      const data = await fetchCategories();
      setCategories(data);
    } catch (err: any) {
      console.error(err);
      setError('Failed to fetch categories. Please run the SQL schema migration first.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      await addCategory(newCategoryName.trim());
      setNewCategoryName('');
      loadCategories();
    } catch (err: any) {
      setError(err.message || 'Failed to add category');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (id: string) => {
    if (!editingName.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      await updateCategory(id, editingName.trim());
      setEditingId(null);
      setEditingName('');
      loadCategories();
    } catch (err: any) {
      setError(err.message || 'Failed to update category');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this category? Products in this category will be updated.')) return;
    try {
      await deleteCategory(id);
      loadCategories();
    } catch (err: any) {
      setError(err.message || 'Failed to delete category');
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      
      {/* Left side: Add Category Form */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm h-fit">
        <h2 className="font-bold text-slate-800 mb-1 flex items-center gap-2">
          <Tag className="w-5 h-5 text-blue-500" /> Add Category
        </h2>
        <p className="text-xs text-slate-400 mb-4">Create product grouping folders</p>

        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Category Name
            </label>
            <input
              id="input_category_name"
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="e.g. Smartphones, Accessories"
              className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-4 py-2.5 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder-slate-400"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 text-rose-500 text-xs bg-rose-50 p-3 rounded-xl border border-rose-100">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            id="btn_add_category"
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-medium py-2.5 rounded-xl text-sm transition-all shadow-md shadow-blue-500/10 disabled:opacity-50"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>Add Category</span>
          </button>
        </form>
      </div>

      {/* Right side: Categories List */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm md:col-span-2">
        <h2 className="font-bold text-slate-800 mb-1">Categories List</h2>
        <p className="text-xs text-slate-400 mb-4">View and manage existing category tags</p>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        ) : categories.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-slate-100 rounded-xl">
            <Tag className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-600">No categories found</h3>
            <p className="text-xs text-slate-400 mt-1">Use the panel on the left to add your first category.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-xs uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Category Name</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm text-slate-600">
                {categories.map((category, idx) => (
                  <tr key={category.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3 px-4 text-slate-400 font-medium">{idx + 1}</td>
                    <td className="py-3 px-4">
                      {editingId === category.id ? (
                        <input
                          id={`input_edit_category_${category.id}`}
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      ) : (
                        <span className="font-semibold text-slate-700">{category.name}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {editingId === category.id ? (
                          <>
                            <button
                              id={`btn_save_category_${category.id}`}
                              onClick={() => handleUpdate(category.id)}
                              className="text-xs font-semibold text-emerald-600 hover:underline px-2 py-1"
                            >
                              Save
                            </button>
                            <button
                              id={`btn_cancel_category_${category.id}`}
                              onClick={() => setEditingId(null)}
                              className="text-xs font-semibold text-slate-400 hover:underline px-2 py-1"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              id={`btn_edit_category_${category.id}`}
                              onClick={() => {
                                setEditingId(category.id);
                                setEditingName(category.name);
                              }}
                              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-blue-600 transition"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              id={`btn_delete_category_${category.id}`}
                              onClick={() => handleDelete(category.id)}
                              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-rose-600 transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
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

    </div>
  );
}
