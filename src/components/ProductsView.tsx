import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  Plus,
  Search,
  Filter,
  Eye,
  Edit2,
  Trash2,
  AlertTriangle,
  Loader2,
  X,
  Image as ImageIcon,
  UploadCloud,
  Link2
} from 'lucide-react';
import { fetchProducts, fetchCategories, addProduct, updateProduct, deleteProduct } from '../lib/db';
import { Product, Category } from '../types';

const DEVICE_PRESETS = [
  {
    name: 'iPhone 15 Pro',
    url: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Galaxy S24',
    url: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Pixel 8 Pro',
    url: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Infinix Hot 70 (128+6), Night Plus',
    url: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Infinix Hot 70 (128+6), Thermo Orange',
    url: 'https://images.unsplash.com/photo-1609081219090-a6d81d3085bf?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Infinix Smart 10 (64+3), Sleek Black',
    url: 'https://images.unsplash.com/photo-1523206489230-c012c64b2b48?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Infinix Smart 20 (128+4), Shadow Black',
    url: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Infinix Smart 20 (128+4), sunlike Orange',
    url: 'https://images.unsplash.com/photo-1557180295-76eee20ae8aa?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Infinix Smart 20 (64+4), sunlike Orange',
    url: 'https://images.unsplash.com/photo-1557180295-76eee20ae8aa?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Techno SPARK 50 (128+6), Dynamic orange',
    url: 'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Techno SPARK 50 Pro (128+6), Dynamic orange',
    url: 'https://images.unsplash.com/photo-1546054454-aa26e2b734c7?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Infinix Hot 40',
    url: 'https://images.unsplash.com/photo-1546054454-aa26e2b734c7?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Tecno Spark 20',
    url: 'https://images.unsplash.com/photo-1533228893044-099c8a96c531?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Vivo V30 Pro',
    url: 'https://images.unsplash.com/photo-1616348436168-de43ad0db179?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Oppo Reno 11',
    url: 'https://images.unsplash.com/photo-1605787020600-b9ebd5df1d07?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Realme 12 Pro',
    url: 'https://images.unsplash.com/photo-1573148195900-7845dcb9b127?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Sleek Black',
    url: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Classic White',
    url: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&auto=format&fit=crop&q=60'
  },
  {
    name: 'Dual Camera',
    url: 'https://images.unsplash.com/photo-1565849328260-577e13b5ef78?w=400&auto=format&fit=crop&q=60'
  }
];

export default function ProductsView() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filter state
  const [search, setSearch] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  
  // Zoom Preview Image Modal State
  const [selectedImagePreview, setSelectedImagePreview] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Form Fields
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    brand: '',
    category_id: '',
    ram: '',
    rom: '',
    screen_size: '',
    color: '',
    purchase_price: 0,
    sale_price: 0,
    stock: 0,
    image_url: '',
    low_stock_threshold: 10
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [p, c] = await Promise.all([fetchProducts(), fetchCategories()]);
      setProducts(p);
      setCategories(c);
    } catch (err) {
      console.error('Error loading products data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      sku: 'SKU-' + Math.floor(100000 + Math.random() * 900000),
      brand: '',
      category_id: categories[0]?.id || '',
      ram: '12 GB',
      rom: '256 GB',
      screen_size: '6.8 inch',
      color: 'Black',
      purchase_price: 0,
      sale_price: 0,
      stock: 0,
      image_url: '',
      low_stock_threshold: 10
    });
    setError('');
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      sku: product.sku,
      brand: product.brand,
      category_id: product.category_id || '',
      ram: product.ram,
      rom: product.rom,
      screen_size: product.screen_size,
      color: product.color,
      purchase_price: Number(product.purchase_price),
      sale_price: Number(product.sale_price),
      stock: product.stock,
      image_url: product.image_url || '',
      low_stock_threshold: product.low_stock_threshold !== undefined && product.low_stock_threshold !== null ? product.low_stock_threshold : 10
    });
    setError('');
    setIsModalOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setError('Image file must be less than 2MB.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({ ...prev, image_url: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setError('Image file must be less than 2MB.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({ ...prev, image_url: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.sku || !formData.brand) {
      setError('Name, SKU, and Brand are required fields.');
      return;
    }
    setSubmitting(true);
    setError('');

    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, formData);
      } else {
        await addProduct(formData);
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setError(err.message || 'Error saving product records.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this product listing?')) return;
    try {
      await deleteProduct(id);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete product.');
    }
  };

  // Filter products list
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      p.brand.toLowerCase().includes(search.toLowerCase());
    
    const matchesBrand = selectedBrand === 'All' || p.brand === selectedBrand;
    const matchesCategory = selectedCategory === 'All' || p.category_id === selectedCategory;
    const matchesStatus = selectedStatus === 'All' || p.status === selectedStatus;

    return matchesSearch && matchesBrand && matchesCategory && matchesStatus;
  });

  // Extract unique brands for filtering dropdown
  const uniqueBrands = Array.from(new Set(products.map((p) => p.brand)));

  return (
    <div className="space-y-6">
      
      {/* Search and Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-slate-100 p-4 rounded-2xl shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          
          {/* Search bar */}
          <div className="relative max-w-xs w-full">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <input
              id="product_search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="w-full bg-slate-50 border border-slate-200 focus:bg-white pl-9 pr-4 py-2 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder-slate-400 text-slate-800"
            />
          </div>

          {/* Category Filter */}
          <select
            id="filter_category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-xs font-semibold px-3 py-2 rounded-xl text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/10"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          {/* Brand Filter */}
          <select
            id="filter_brand"
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-xs font-semibold px-3 py-2 rounded-xl text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/10"
          >
            <option value="All">All Brands</option>
            {uniqueBrands.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            id="filter_status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-xs font-semibold px-3 py-2 rounded-xl text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/10"
          >
            <option value="All">All Status</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>

        </div>

        <button
          id="btn_add_product"
          onClick={openAddModal}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-medium py-2 px-4 rounded-xl text-sm transition shadow-md shadow-blue-500/10 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Product List Table Card */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed border-slate-100 rounded-xl">
            <Smartphone className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-base font-bold text-slate-600">No mobile listings found</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              Add your first mobile phone details or adjust filters to view matching product inventory records.
            </p>
            <button
              id="btn_add_first_product"
              onClick={openAddModal}
              className="mt-4 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-medium py-2 px-4 rounded-xl text-xs transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add First Product</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-5">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-xs uppercase tracking-wider font-semibold">
                  <th className="py-3 px-5">Product Details</th>
                  <th className="py-3 px-4">Brand</th>
                  <th className="py-3 px-4 text-center">Specs (RAM/ROM)</th>
                  <th className="py-3 px-4 text-right">Purchase Price</th>
                  <th className="py-3 px-4 text-right">Sale Price</th>
                  <th className="py-3 px-4 text-center">Stock</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm text-slate-600">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-slate-50 border border-slate-100 rounded-xl overflow-hidden flex items-center justify-center text-slate-400 shrink-0 select-none">
                          {p.image_url ? (
                            <img
                              src={p.image_url}
                              alt={p.name}
                              referrerPolicy="no-referrer"
                              onClick={() => setSelectedImagePreview(p.image_url || null)}
                              className="w-full h-full object-cover cursor-zoom-in hover:scale-110 transition duration-200"
                              onError={(e) => {
                                // fallback if image fails to load
                                (e.currentTarget as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <Smartphone className="w-5 h-5" />
                          )}
                        </div>
                        <div>
                          <span className="font-bold text-slate-800 block">{p.name}</span>
                          <span className="text-[10px] text-slate-400 font-mono block mt-0.5">SKU: {p.sku}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">{p.brand}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="text-xs text-slate-500 font-medium block">
                        {p.ram} / {p.rom}
                      </span>
                      <span className="text-[10px] text-slate-400 mt-0.5 block">{p.screen_size}</span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-700">
                      ৳ {Number(p.purchase_price).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-blue-600">
                      ৳ {Number(p.sale_price).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-bold text-slate-800 block">{p.stock}</span>
                      <span className="text-[10px] text-slate-400 block mt-0.5 font-medium">Alert &lt;= {p.low_stock_threshold !== undefined && p.low_stock_threshold !== null ? p.low_stock_threshold : 10}</span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-block text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                        p.status === 'In Stock'
                          ? 'bg-emerald-50 text-emerald-600'
                          : p.status === 'Low Stock'
                          ? 'bg-amber-50 text-amber-600'
                          : 'bg-rose-50 text-rose-600'
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          id={`btn_edit_product_${p.id}`}
                          onClick={() => openEditModal(p)}
                          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-blue-600 transition"
                          title="Edit product"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          id={`btn_delete_product_${p.id}`}
                          onClick={() => handleDelete(p.id)}
                          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-rose-600 transition"
                          title="Delete product"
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

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl w-full max-w-2xl border border-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-bold text-slate-800 text-lg">
                {editingProduct ? 'Edit Product Listing' : 'Add New Product'}
              </h2>
              <button
                id="close_product_modal"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-200/50 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Product Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Product Name *
                  </label>
                  <input
                    id="form_product_name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Samsung Galaxy S24 Ultra"
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder-slate-400"
                  />
                </div>

                {/* SKU Code */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    SKU Code / Model ID *
                  </label>
                  <input
                    id="form_product_sku"
                    type="text"
                    required
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    placeholder="e.g. SS24U-256"
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder-slate-400 font-mono"
                  />
                </div>

                {/* Brand */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Brand *
                  </label>
                  <input
                    id="form_product_brand"
                    type="text"
                    required
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    placeholder="e.g. Samsung, Apple, OnePlus"
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder-slate-400"
                  />
                </div>

                {/* Category */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Category *
                  </label>
                  <select
                    id="form_product_category"
                    required
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                {/* RAM */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    RAM Size
                  </label>
                  <input
                    id="form_product_ram"
                    type="text"
                    value={formData.ram}
                    onChange={(e) => setFormData({ ...formData, ram: e.target.value })}
                    placeholder="e.g. 12 GB"
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder-slate-400"
                  />
                </div>

                {/* ROM */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    ROM Size
                  </label>
                  <input
                    id="form_product_rom"
                    type="text"
                    value={formData.rom}
                    onChange={(e) => setFormData({ ...formData, rom: e.target.value })}
                    placeholder="e.g. 256 GB"
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder-slate-400"
                  />
                </div>

                {/* Screen Size */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Screen Size
                  </label>
                  <input
                    id="form_product_screen"
                    type="text"
                    value={formData.screen_size}
                    onChange={(e) => setFormData({ ...formData, screen_size: e.target.value })}
                    placeholder="e.g. 6.8 inch"
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder-slate-400"
                  />
                </div>

                {/* Color */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Color option
                  </label>
                  <input
                    id="form_product_color"
                    type="text"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    placeholder="e.g. Titanium Black"
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder-slate-400"
                  />
                </div>

                {/* Purchase Price */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Purchase Price (৳)
                  </label>
                  <input
                    id="form_product_purchase_price"
                    type="number"
                    min="0"
                    value={formData.purchase_price}
                    onChange={(e) => setFormData({ ...formData, purchase_price: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>

                {/* Sale Price */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Sale Price (৳)
                  </label>
                  <input
                    id="form_product_sale_price"
                    type="number"
                    min="0"
                    value={formData.sale_price}
                    onChange={(e) => setFormData({ ...formData, sale_price: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>

                {/* Stock Quantity */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                    Stock Quantity
                  </label>
                  <input
                    id="form_product_stock"
                    type="number"
                    min="0"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>

                {/* Stock Alert Threshold */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>Stock Alert Threshold</span>
                  </label>
                  <input
                    id="form_product_low_stock_threshold"
                    type="number"
                    min="0"
                    required
                    value={formData.low_stock_threshold}
                    onChange={(e) => setFormData({ ...formData, low_stock_threshold: Number(e.target.value) })}
                    placeholder="Default 10"
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-amber-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-semibold"
                  />
                </div>

              </div>

              {/* Product Image Upload / Selector Section */}
              <div className="bg-slate-50 p-4 border border-slate-100 rounded-xl space-y-3">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Product Image Option
                </label>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* File Upload Dropzone / Live Preview */}
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center transition-all min-h-[140px] text-center bg-white ${
                      isDragOver
                        ? 'border-blue-500 bg-blue-50/20'
                        : formData.image_url
                        ? 'border-emerald-200 bg-emerald-50/10'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {formData.image_url ? (
                      <div className="relative group w-full flex flex-col items-center">
                        <img
                          src={formData.image_url}
                          alt="Product Preview"
                          referrerPolicy="no-referrer"
                          className="h-20 w-auto rounded-lg object-cover shadow-sm border border-slate-100"
                        />
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, image_url: '' })}
                          className="mt-2 text-[10px] font-semibold text-rose-500 bg-rose-50 hover:bg-rose-100 px-2 py-1 rounded-md transition"
                        >
                          Remove Image
                        </button>
                      </div>
                    ) : (
                      <label className="cursor-pointer flex flex-col items-center w-full">
                        <UploadCloud className="w-8 h-8 text-slate-400 mb-1" />
                        <span className="text-xs font-bold text-slate-700">Drag & drop product image here</span>
                        <span className="text-[10px] text-slate-400 mt-1">Or click to select file (Max 2MB)</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleFileChange}
                        />
                      </label>
                    )}
                  </div>

                  {/* URL Paste & Presets */}
                  <div className="flex flex-col justify-between space-y-3">
                    {/* Paste URL */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                        Or Paste Image URL
                      </label>
                      <div className="relative">
                        <Link2 className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                        <input
                          type="text"
                          value={formData.image_url.startsWith('data:') ? '' : formData.image_url}
                          onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                          placeholder="https://example.com/phone.jpg"
                          className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                      </div>
                    </div>

                    {/* Presets Grid */}
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                        Or Choose from Presets
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {DEVICE_PRESETS.map((preset) => (
                          <button
                            key={preset.name}
                            type="button"
                            onClick={() => setFormData({ ...formData, image_url: preset.url })}
                            className="text-[10px] py-1 px-1.5 border border-slate-200 rounded bg-white hover:bg-slate-50 hover:border-slate-300 font-medium text-slate-600 truncate text-center"
                            title={preset.name}
                          >
                            {preset.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 text-rose-500 text-xs bg-rose-50 p-3 rounded-xl border border-rose-100">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  id="btn_cancel_product"
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-sm font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  id="btn_save_product"
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-semibold transition shadow-md shadow-blue-500/10 flex items-center gap-1.5"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Product</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Zoom Image Preview Modal */}
      {selectedImagePreview && (
        <div
          className="fixed inset-0 bg-slate-900/80 z-50 flex items-center justify-center p-4 backdrop-blur-md cursor-zoom-out animate-fade-in"
          onClick={() => setSelectedImagePreview(null)}
        >
          <div className="relative max-w-3xl max-h-[85vh] overflow-hidden rounded-2xl bg-white border border-slate-800 p-2 shadow-2xl">
            <button
              onClick={() => setSelectedImagePreview(null)}
              className="absolute top-4 right-4 bg-slate-900/60 hover:bg-slate-900/80 text-white p-1.5 rounded-full backdrop-blur transition"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={selectedImagePreview}
              alt="Zoomed product preview"
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[80vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}

    </div>
  );
}
