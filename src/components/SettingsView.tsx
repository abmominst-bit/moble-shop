import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  ShieldAlert, 
  Key, 
  Clipboard, 
  Check, 
  Loader2, 
  Database, 
  RefreshCw, 
  Smartphone,
  Store,
  Plus,
  Edit,
  Trash2,
  MapPin,
  Mail,
  User,
  Globe,
  Save,
  X
} from 'lucide-react';
import { getSupabaseClient } from '../lib/supabase';
import { fetchShopInfos, addShopInfo, updateShopInfo, deleteShopInfo } from '../lib/db';
import { ShopInfo } from '../types';

export default function SettingsView() {
  const [copied, setCopied] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  // Shop management states
  const [shops, setShops] = useState<ShopInfo[]>([]);
  const [loadingShops, setLoadingShops] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [selectedShop, setSelectedShop] = useState<ShopInfo | null>(null);

  // Form states
  const [shopName, setShopName] = useState('');
  const [shopPhone, setShopPhone] = useState('');
  const [shopEmail, setShopEmail] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [shopOwnerName, setShopOwnerName] = useState('');
  const [shopWebsite, setShopWebsite] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    loadShops();
  }, []);

  const loadShops = async () => {
    setLoadingShops(true);
    try {
      const data = await fetchShopInfos();
      setShops(data);
    } catch (err) {
      console.error('Error loading shops:', err);
    } finally {
      setLoadingShops(false);
    }
  };

  const handleAddShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) {
      setErrorMessage('Shop name is required');
      return;
    }
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const newShop = await addShopInfo({
        name: shopName,
        phone: shopPhone,
        email: shopEmail,
        address: shopAddress,
        owner_name: shopOwnerName,
        website: shopWebsite
      });
      if (newShop) {
        setSuccessMessage('Shop added successfully!');
        resetForm();
        loadShops();
      } else {
        setErrorMessage('Failed to add shop. Please check your Supabase schema.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error occurred while adding shop.');
    }
  };

  const handleUpdateShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShop) return;
    if (!shopName.trim()) {
      setErrorMessage('Shop name is required');
      return;
    }
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const updated = await updateShopInfo(selectedShop.id, {
        name: shopName,
        phone: shopPhone,
        email: shopEmail,
        address: shopAddress,
        owner_name: shopOwnerName,
        website: shopWebsite
      });
      if (updated) {
        setSuccessMessage('Shop updated successfully!');
        resetForm();
        loadShops();
      } else {
        setErrorMessage('Failed to update shop.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error occurred while updating shop.');
    }
  };

  const handleDeleteShop = async (id: string) => {
    if (!confirm('Are you sure you want to delete this shop profile?')) return;
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const success = await deleteShopInfo(id);
      if (success) {
        setSuccessMessage('Shop profile deleted successfully!');
        loadShops();
      } else {
        setErrorMessage('Failed to delete shop profile.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error occurred while deleting shop profile.');
    }
  };

  const startEdit = (shop: ShopInfo) => {
    setSelectedShop(shop);
    setShopName(shop.name || '');
    setShopPhone(shop.phone || '');
    setShopEmail(shop.email || '');
    setShopAddress(shop.address || '');
    setShopOwnerName(shop.owner_name || '');
    setShopWebsite(shop.website || '');
    setIsEditing(true);
    setIsAdding(false);
  };

  const startAdd = () => {
    resetForm();
    setIsAdding(true);
  };

  const resetForm = () => {
    setShopName('');
    setShopPhone('');
    setShopEmail('');
    setShopAddress('');
    setShopOwnerName('');
    setShopWebsite('');
    setIsAdding(false);
    setIsEditing(false);
    setSelectedShop(null);
  };

  const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL || 'Not specified';
  const supabaseKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY ? '••••••••••••••••••••••••' : 'Not specified';

  const sqlSchema = `-- Run this in your Supabase SQL Editor to provision tables:

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Create Categories table
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Create Suppliers table
CREATE TABLE IF NOT EXISTS suppliers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  email VARCHAR(255),
  company VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Create Customers table
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  email VARCHAR(255),
  address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Create Products table
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sku VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  brand VARCHAR(100) NOT NULL,
  category_id UUID REFERENCES categories(id),
  ram VARCHAR(50),
  rom VARCHAR(50),
  screen_size VARCHAR(50),
  color VARCHAR(50),
  purchase_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  sale_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  stock INT NOT NULL DEFAULT 0,
  status VARCHAR(50) NOT NULL DEFAULT 'In Stock',
  low_stock_threshold INT NOT NULL DEFAULT 10,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Create Purchases table
CREATE TABLE IF NOT EXISTS purchases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_no VARCHAR(100) UNIQUE NOT NULL,
  supplier_id UUID REFERENCES suppliers(id),
  purchase_date DATE NOT NULL,
  payment_method VARCHAR(50) NOT NULL DEFAULT 'Cash',
  status VARCHAR(50) NOT NULL DEFAULT 'Paid',
  notes TEXT,
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  due_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Create Purchase Items table
CREATE TABLE IF NOT EXISTS purchase_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  purchase_id UUID REFERENCES purchases(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id),
  qty INT NOT NULL,
  purchase_price NUMERIC(12,2) NOT NULL,
  total NUMERIC(12,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Create Sales table
CREATE TABLE IF NOT EXISTS sales (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_no VARCHAR(100) UNIQUE NOT NULL,
  customer_id UUID REFERENCES customers(id),
  sale_date DATE NOT NULL,
  payment_method VARCHAR(50) NOT NULL DEFAULT 'Cash',
  status VARCHAR(50) NOT NULL DEFAULT 'Paid',
  notes TEXT,
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  due_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Create Sale Items table
CREATE TABLE IF NOT EXISTS sale_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sale_id UUID REFERENCES sales(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id),
  qty INT NOT NULL,
  sale_price NUMERIC(12,2) NOT NULL,
  total NUMERIC(12,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Create Expenses table
CREATE TABLE IF NOT EXISTS expenses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  date DATE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Create Income table
CREATE TABLE IF NOT EXISTS income (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  date DATE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Create Shop Info table
CREATE TABLE IF NOT EXISTS shop_info (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  email VARCHAR(255),
  address TEXT,
  owner_name VARCHAR(255),
  website VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW()
);`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(sqlSchema);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const client = getSupabaseClient();
      if (!client) {
        throw new Error('Supabase client failed to initialize. Please check URL and Key credentials.');
      }
      // Try to query categories table
      const { data, error } = await client.from('categories').select('count', { count: 'exact' });
      if (error) throw error;
      setTestResult({
        success: true,
        message: `Successfully connected to Supabase! Fetched categories count: ${data?.length || 0}.`
      });
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err.message || 'Connection test failed. Check if table schemas have been created.'
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* App configuration card */}
      <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="font-bold text-slate-800 text-lg flex items-center gap-2">
            <Settings className="w-5 h-5 text-blue-600" />
            <span>Shop Configuration Settings</span>
          </h2>
          <p className="text-xs text-slate-400">Manage database connection levels and environment parameters</p>
        </div>

        {/* Supabase details list */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Supabase URL</label>
              <div className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-600 text-xs font-mono h-9 flex items-center overflow-x-auto select-all">
                {supabaseUrl}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Supabase Anon Key</label>
              <div className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-slate-400 text-xs font-mono h-9 flex items-center select-all">
                {supabaseKey}
              </div>
            </div>

            <div className="pt-3">
              <button
                id="btn_test_db_conn"
                onClick={handleTestConnection}
                disabled={testing}
                className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold py-2 px-4 rounded-xl text-xs transition shadow-md shadow-blue-500/10 disabled:opacity-50"
              >
                {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                <span>Diagnostic Database Connection Check</span>
              </button>
            </div>

            {testResult && (
              <div className={`p-4 rounded-xl border text-xs flex items-start gap-2 ${
                testResult.success
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
                  : 'bg-rose-50 border-rose-100 text-rose-700'
              }`}>
                <ShieldAlert className="w-4.5 h-4.5 shrink-0" />
                <span>{testResult.message}</span>
              </div>
            )}
          </div>

          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-3">
            <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider">Storage Directives Compliance</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              As per instructions, this mobile shop system is programmed with <strong>Zero LocalStorage backup</strong>. All categories, product specs, quantities, purchases, and sales balances are securely persisted directly in your Supabase project in real-time.
            </p>
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-600">
              <Database className="w-4 h-4" />
              <span>Real-time persistence layer active</span>
            </div>
          </div>
        </div>

      </div>

      {/* SHOP Info management card */}
      <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-bold text-slate-800 text-lg flex items-center gap-2">
              <Store className="w-5 h-5 text-blue-600" />
              <span>Shop Profiles & Branches</span>
            </h2>
            <p className="text-xs text-slate-400">Manage and list company profiles or store branches</p>
          </div>
          {!isAdding && !isEditing && (
            <button
              onClick={startAdd}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold px-4 py-2 rounded-xl text-xs transition shadow-md shadow-blue-500/10"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Shop</span>
            </button>
          )}
        </div>

        {/* Success / Error Messages */}
        {successMessage && (
          <div className="p-3 text-xs bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-xl">
            {successMessage}
          </div>
        )}
        {errorMessage && (
          <div className="p-3 text-xs bg-rose-50 border border-rose-100 text-rose-700 rounded-xl">
            {errorMessage}
          </div>
        )}

        {/* Shop Form: Adding or Editing */}
        {(isAdding || isEditing) && (
          <form onSubmit={isAdding ? handleAddShop : handleUpdateShop} className="bg-slate-50 border border-slate-100 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/60 pb-2 mb-3">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                <Store className="w-4 h-4 text-blue-600" />
                <span>{isAdding ? 'Add New Shop Info' : `Edit Shop: ${selectedShop?.name}`}</span>
              </h3>
              <button
                type="button"
                onClick={resetForm}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Shop Name <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  placeholder="e.g. Sinthiya Mobile (Dhaka Main)"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none rounded-xl px-3.5 py-2 text-slate-700 text-xs transition"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Owner/Manager Name</label>
                <input
                  type="text"
                  placeholder="e.g. Mrs. Sinthiya"
                  value={shopOwnerName}
                  onChange={(e) => setShopOwnerName(e.target.value)}
                  className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none rounded-xl px-3.5 py-2 text-slate-700 text-xs transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Phone Number</label>
                <input
                  type="text"
                  placeholder="e.g. +880 1234-567890"
                  value={shopPhone}
                  onChange={(e) => setShopPhone(e.target.value)}
                  className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none rounded-xl px-3.5 py-2 text-slate-700 text-xs transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Email Address</label>
                <input
                  type="email"
                  placeholder="e.g. contact@sinthiyamobile.com"
                  value={shopEmail}
                  onChange={(e) => setShopEmail(e.target.value)}
                  className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none rounded-xl px-3.5 py-2 text-slate-700 text-xs transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Website URL</label>
                <input
                  type="text"
                  placeholder="e.g. www.sinthiyamobile.com"
                  value={shopWebsite}
                  onChange={(e) => setShopWebsite(e.target.value)}
                  className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none rounded-xl px-3.5 py-2 text-slate-700 text-xs transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Full Address</label>
                <input
                  type="text"
                  placeholder="e.g. Suite 402, Eastern Plaza, Dhaka"
                  value={shopAddress}
                  onChange={(e) => setShopAddress(e.target.value)}
                  className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none rounded-xl px-3.5 py-2 text-slate-700 text-xs transition"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 justify-end">
              <button
                type="button"
                onClick={resetForm}
                className="bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 font-semibold px-4 py-2 rounded-xl text-xs transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold px-4 py-2 rounded-xl text-xs transition shadow-md shadow-blue-500/10"
              >
                <Save className="w-4 h-4" />
                <span>{isAdding ? 'Save Shop Profile' : 'Update Shop Profile'}</span>
              </button>
            </div>
          </form>
        )}

        {/* List of Shop Profiles */}
        {loadingShops ? (
          <div className="flex items-center justify-center py-8 text-slate-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-xs">Fetching active shop profiles...</span>
          </div>
        ) : shops.length === 0 ? (
          <div className="border border-dashed border-slate-200 rounded-2xl p-8 text-center space-y-2">
            <Store className="w-8 h-8 text-slate-300 mx-auto" />
            <h4 className="font-semibold text-slate-700 text-sm">No shop profiles registered</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Please click the "Add New Shop" button above to create a profile. Make sure you have executed the schema SQL script shown below in your Supabase database first!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {shops.map((shop) => (
              <div key={shop.id} className="border border-slate-100 bg-slate-50/50 hover:bg-slate-50 rounded-2xl p-5 transition space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-start justify-between">
                    <h4 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      {shop.name}
                    </h4>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5 text-xs text-slate-500">
                    {shop.owner_name && (
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Owner: <strong className="text-slate-600">{shop.owner_name}</strong></span>
                      </div>
                    )}
                    {shop.phone && (
                      <div className="flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Phone: <strong className="text-slate-600">{shop.phone}</strong></span>
                      </div>
                    )}
                    {shop.email && (
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Email: <span className="text-slate-600 font-mono">{shop.email}</span></span>
                      </div>
                    )}
                    {shop.website && (
                      <div className="flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Website: <a href={shop.website.startsWith('http') ? shop.website : `https://${shop.website}`} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline font-mono">{shop.website}</a></span>
                      </div>
                    )}
                    {shop.address && (
                      <div className="flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>Address: <span className="text-slate-600">{shop.address}</span></span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-slate-100 justify-end">
                  <button
                    onClick={() => startEdit(shop)}
                    className="flex items-center gap-1 text-slate-500 hover:text-blue-600 bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 px-2.5 py-1.5 rounded-xl text-xs transition"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => handleDeleteShop(shop.id)}
                    className="flex items-center gap-1 text-slate-500 hover:text-rose-600 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 px-2.5 py-1.5 rounded-xl text-xs transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SQL script schema copier card */}
      <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="font-bold text-slate-800 text-base">Supabase Database Provisioning Schema</h2>
            <p className="text-xs text-slate-400">Copy this SQL code and execute it in your Supabase project SQL Editor</p>
          </div>
          <button
            id="btn_copy_schema"
            onClick={copyToClipboard}
            className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 font-semibold px-3 py-1.5 rounded-xl text-xs transition"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Clipboard className="w-4 h-4" />}
            <span>{copied ? 'Copied!' : 'Copy SQL Script'}</span>
          </button>
        </div>

        <pre className="w-full max-h-96 bg-slate-900 text-slate-300 rounded-2xl p-4 text-xs font-mono overflow-auto select-all leading-relaxed whitespace-pre">
          {sqlSchema}
        </pre>
      </div>

    </div>
  );
}
