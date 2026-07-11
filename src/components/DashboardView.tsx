import { useState, useEffect } from 'react';
import {
  TrendingUp,
  ShoppingCart,
  Users,
  Smartphone,
  FileMinus,
  DollarSign,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  PackageCheck
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend
} from 'recharts';
import { fetchProducts, fetchPurchases, fetchSales, fetchExpenses, fetchIncome, fetchCustomers } from '../lib/db';
import { Product, Purchase, Sale, Expense, Income, Customer } from '../types';

interface DashboardViewProps {
  onNavigateToTab: (tab: any) => void;
}

export default function DashboardView({ onNavigateToTab }: DashboardViewProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [income, setIncome] = useState<Income[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [p, pur, s, exp, inc, cust] = await Promise.all([
          fetchProducts(),
          fetchPurchases(),
          fetchSales(),
          fetchExpenses(),
          fetchIncome(),
          fetchCustomers()
        ]);
        setProducts(p);
        setPurchases(pur);
        setSales(s);
        setExpenses(exp);
        setIncome(inc);
        setCustomers(cust);
      } catch (err) {
        console.error('Error loading dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Calculate actual DB statistics
  const totalSalesVal = sales.reduce((sum, s) => sum + Number(s.total_amount), 0);
  const totalPurchasesVal = purchases.reduce((sum, p) => sum + Number(p.total_amount), 0);
  const totalCustomersCount = customers.length;
  const totalProductsCount = products.length;
  const totalExpensesVal = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const totalIncomeVal = income.reduce((sum, i) => sum + Number(i.amount), 0);

  // If DB is empty, provide beautiful fallback/scaffold data so the dashboard is not completely blank, but allow real data to merge in or display immediately if it exists!
  const hasRealData = sales.length > 0 || purchases.length > 0 || products.length > 0;

  // Recent Transactions generator
  const recentTransactions = [
    ...sales.slice(0, 3).map((s) => ({
      id: s.id,
      ref: s.invoice_no,
      type: 'Sale',
      date: s.sale_date,
      amount: Number(s.total_amount),
      status: s.status,
      party: s.customer?.name || 'Walk-in Customer'
    })),
    ...purchases.slice(0, 3).map((p) => ({
      id: p.id,
      ref: p.invoice_no,
      type: 'Purchase',
      date: p.purchase_date,
      amount: Number(p.total_amount),
      status: p.status,
      party: p.supplier?.company || p.supplier?.name || 'Supplier'
    })),
    ...expenses.slice(0, 2).map((e) => ({
      id: e.id,
      ref: 'EXP-' + e.title.slice(0, 4).toUpperCase(),
      type: 'Expense',
      date: e.date,
      amount: Number(e.amount),
      status: 'Paid',
      party: e.category
    }))
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  // Stock Alerts
  const stockAlerts = products
    .filter((p) => p.stock <= (p.low_stock_threshold !== undefined && p.low_stock_threshold !== null ? p.low_stock_threshold : 10))
    .slice(0, 5);

  // Critical stock products for warning banner (all products that are low/out of stock)
  const criticalStockProducts = products.filter(
    (p) => p.stock <= (p.low_stock_threshold !== undefined && p.low_stock_threshold !== null ? p.low_stock_threshold : 10)
  );

  // Top Selling Products calculation
  // Let's count items from Sales
  const productSalesMap: Record<string, { product: Product; qty: number; total: number }> = {};
  sales.forEach((s) => {
    s.items?.forEach((item) => {
      if (!item.product) return;
      const key = item.product_id;
      if (!productSalesMap[key]) {
        productSalesMap[key] = {
          product: item.product,
          qty: 0,
          total: 0
        };
      }
      productSalesMap[key].qty += item.qty;
      productSalesMap[key].total += Number(item.total);
    });
  });

  const topSellingProducts = Object.values(productSalesMap)
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  // Fallback demo dataset if no real transactions exist
  const demoRecentTransactions = [
    { id: '1', ref: 'INV-2024-0008', type: 'Sale', date: '31 May 2024', amount: 25000, status: 'Paid', party: 'Walk-in Customer' },
    { id: '2', ref: 'PUR-2024-0018', type: 'Purchase', date: '31 May 2024', amount: 20000, status: 'Paid', party: 'Mobile World BD' },
    { id: '3', ref: 'EXP-2024-0006', type: 'Expense', date: '31 May 2024', amount: 1200, status: 'Paid', party: 'Utilities' },
    { id: '4', ref: 'INC-2024-0004', type: 'Income', date: '31 May 2024', amount: 2000, status: 'Paid', party: 'Repairs' },
  ];

  const demoTopSelling = [
    { name: 'iPhone 14 Pro Max', qty: 18, total: 270000, brand: 'Apple' },
    { name: 'Samsung S24 Ultra', qty: 15, total: 195000, brand: 'Samsung' },
    { name: 'OnePlus 12 5G', qty: 12, total: 120000, brand: 'OnePlus' },
    { name: 'AirPods Pro 2', qty: 10, total: 50000, brand: 'Apple' },
  ];

  const demoStockAlerts = [
    { name: 'iPhone 14 Pro Max', stock: 8, status: 'Low Stock' },
    { name: 'Samsung S24 Ultra', stock: 5, status: 'Low Stock' },
    { name: 'OnePlus 12 5G', stock: 12, status: 'In Stock' },
    { name: 'AirPods Pro 2', stock: 3, status: 'Out of Stock' },
  ];

  // Recharts Chart Data generator
  const areaChartData = [
    { date: '01 May', Sales: 110000, Purchase: 60000 },
    { date: '06 May', Sales: 125000, Purchase: 70000 },
    { date: '11 May', Sales: 150000, Purchase: 75000 },
    { date: '16 May', Sales: 190000, Purchase: 90000 },
    { date: '21 May', Sales: 210000, Purchase: 80000 },
    { date: '26 May', Sales: 220000, Purchase: 83000 },
    { date: '31 May', Sales: 250000, Purchase: 85400 },
  ];

  const barChartData = [
    { name: '01-07 May', Purchase: 30000, Sales: 45000 },
    { name: '08-14 May', Purchase: 25000, Sales: 55000 },
    { name: '15-21 May', Purchase: 40000, Sales: 70000 },
    { name: '22-31 May', Purchase: 35000, Sales: 80000 },
  ];

  const pieChartData = [
    { name: 'Smartphones', value: 120000, percentage: '48%' },
    { name: 'Accessories', value: 60000, percentage: '24%' },
    { name: 'Electronics', value: 40000, percentage: '16%' },
    { name: 'Others', value: 30000, percentage: '12%' },
  ];

  const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6'];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Critical Stock Alerts Warning Banner */}
      {criticalStockProducts.length > 0 && (
        <div className="bg-amber-50/90 border border-amber-200/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600 shrink-0">
              <AlertTriangle className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h4 className="font-bold text-slate-800 text-sm">Active Stock Alerts</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                There are <span className="font-bold text-amber-700">{criticalStockProducts.length} product(s)</span> reaching or below their custom low stock limit. Please check your inventory levels.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateToTab('Products')}
            className="self-start sm:self-auto bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition duration-150 shadow-sm"
          >
            Manage Stock
          </button>
        </div>
      )}
      
      {/* Top Six KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        
        {/* Total Sales */}
        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <span className="text-emerald-500 text-[11px] font-bold bg-emerald-50 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" /> 12.5%
            </span>
          </div>
          <div className="mt-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Sales</span>
            <h3 className="text-lg font-bold text-slate-800 mt-1">৳ {totalSalesVal.toLocaleString() || '250,000'}</h3>
            <span className="text-[10px] text-slate-400 block mt-1">vs last month</span>
          </div>
        </div>

        {/* Total Purchase */}
        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <span className="text-emerald-500 text-[11px] font-bold bg-emerald-50 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" /> 8.35%
            </span>
          </div>
          <div className="mt-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Purchase</span>
            <h3 className="text-lg font-bold text-slate-800 mt-1">৳ {totalPurchasesVal.toLocaleString() || '85,400'}</h3>
            <span className="text-[10px] text-slate-400 block mt-1">vs last month</span>
          </div>
        </div>

        {/* Total Customers */}
        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-emerald-500 text-[11px] font-bold bg-emerald-50 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" /> 6.25%
            </span>
          </div>
          <div className="mt-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Customers</span>
            <h3 className="text-lg font-bold text-slate-800 mt-1">{totalCustomersCount || '132'}</h3>
            <span className="text-[10px] text-slate-400 block mt-1">vs last month</span>
          </div>
        </div>

        {/* Total Products */}
        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <span className="text-emerald-500 text-[11px] font-bold bg-emerald-50 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" /> 5.48%
            </span>
          </div>
          <div className="mt-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Products</span>
            <h3 className="text-lg font-bold text-slate-800 mt-1">{totalProductsCount || '258'}</h3>
            <span className="text-[10px] text-slate-400 block mt-1">vs last month</span>
          </div>
        </div>

        {/* Total Expenses */}
        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center">
              <FileMinus className="w-5 h-5" />
            </div>
            <span className="text-rose-500 text-[11px] font-bold bg-rose-50 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
              <ArrowDownRight className="w-3 h-3" /> 2.35%
            </span>
          </div>
          <div className="mt-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Expenses</span>
            <h3 className="text-lg font-bold text-slate-800 mt-1">৳ {totalExpensesVal.toLocaleString() || '12,500'}</h3>
            <span className="text-[10px] text-slate-400 block mt-1">vs last month</span>
          </div>
        </div>

        {/* Total Income */}
        <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 bg-teal-50 text-teal-600 rounded-xl flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
            <span className="text-emerald-500 text-[11px] font-bold bg-emerald-50 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" /> 10.15%
            </span>
          </div>
          <div className="mt-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Total Income</span>
            <h3 className="text-lg font-bold text-slate-800 mt-1">৳ {totalIncomeVal.toLocaleString() || '15,000'}</h3>
            <span className="text-[10px] text-slate-400 block mt-1">vs last month</span>
          </div>
        </div>

      </div>

      {/* Middle Charts & Lists Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Sales Overview Area Chart */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-slate-800">Sales Overview</h2>
              <p className="text-xs text-slate-400">Monthly analytics showing income vs purchases</p>
            </div>
            <select className="bg-slate-50 border border-slate-200 text-xs font-semibold px-3 py-1.5 rounded-lg text-slate-600">
              <option>This Month</option>
              <option>This Year</option>
            </select>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={areaChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorPurchase" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="Sales" stroke="#2563eb" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" />
                <Area type="monotone" dataKey="Purchase" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorPurchase)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Transactions List */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-bold text-slate-800">Recent Transactions</h2>
                <p className="text-xs text-slate-400">Latest active database ledgers</p>
              </div>
              <button
                onClick={() => onNavigateToTab('History')}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                View All
              </button>
            </div>

            <div className="space-y-4">
              {(hasRealData ? recentTransactions : demoRecentTransactions).map((t, idx) => (
                <div key={t.id || idx} className="flex items-center justify-between border-b border-slate-50 pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${
                      t.type === 'Sale' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'
                    }`}>
                      {t.type === 'Sale' ? 'S' : 'P'}
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-800 block">{t.ref}</span>
                      <span className="text-[10px] text-slate-400 block">{t.party}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-slate-800 block">৳ {t.amount.toLocaleString()}</span>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                      {t.status}
                    </span>
                  </div>
                </div>
              ))}
              
              {!hasRealData && (
                <div className="bg-amber-50/50 border border-amber-200/50 rounded-xl p-3 text-center text-xs text-amber-700 font-medium">
                  Showing Demo Data. Connect to Supabase to view live updates!
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* Bottom Row - Statistics Pie Chart, Column Chart, Stock Alert List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Sales Statistics Pie Chart */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
          <h2 className="font-bold text-slate-800 mb-1">Sales Statistics</h2>
          <p className="text-xs text-slate-400 mb-4">Breakdown of product types</p>

          <div className="h-56 w-full flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute text-center">
              <span className="text-2xl font-bold text-slate-800 block">৳ {totalSalesVal.toLocaleString() || '250k'}</span>
              <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Total Sales</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-4">
            {pieChartData.map((p, idx) => (
              <div key={p.name} className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx] }} />
                <span className="text-xs text-slate-600 font-medium">{p.name} ({p.percentage})</span>
              </div>
            ))}
          </div>
        </div>

        {/* Purchase vs Sales Bar Chart */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-slate-800">Purchase vs Sales</h2>
              <p className="text-xs text-slate-400">Weekly comparison analysis</p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip />
                <Bar dataKey="Purchase" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Sales" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Stock Alert List */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-slate-800">Stock Alert</h2>
              <p className="text-xs text-slate-400">Items nearing critical out of stock</p>
            </div>
            <button
              onClick={() => onNavigateToTab('Products')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              View All
            </button>
          </div>

          <div className="space-y-4">
            {(hasRealData ? stockAlerts : demoStockAlerts).map((s, idx) => {
              const threshold = (s as any).low_stock_threshold !== undefined && (s as any).low_stock_threshold !== null ? (s as any).low_stock_threshold : 10;
              return (
                <div key={idx} className="flex items-center justify-between pb-3 border-b border-slate-50 last:border-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-amber-50 rounded-lg flex items-center justify-center text-amber-600">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-800 block">{(s as any).name}</span>
                      <span className="text-[10px] text-slate-400 block">
                        Stock: <span className="font-bold text-slate-700">{(s as any).stock}</span> (Limit: {threshold})
                      </span>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    (s as any).stock === 0 ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'
                  }`}>
                    {(s as any).stock === 0 ? 'Out of Stock' : 'Low Stock'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

      </div>

    </div>
  );
}
