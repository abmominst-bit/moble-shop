import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, ShoppingCart, FileMinus, DollarSign, Loader2, Calendar, CalendarDays, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { fetchSales, fetchPurchases, fetchExpenses, fetchIncome } from '../lib/db';
import { Sale, Purchase, Expense, Income } from '../types';

export default function ReportsView() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [income, setIncome] = useState<Income[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(1); // start of month
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  const [breakdownTab, setBreakdownTab] = useState<'daily' | 'monthly' | 'yearly'>('daily');

  const setQuickRange = (range: 'today' | 'this_month' | 'last_30' | 'this_year' | 'all') => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    if (range === 'today') {
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (range === 'this_month') {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      setStartDate(start.toISOString().split('T')[0]);
      setEndDate(todayStr);
    } else if (range === 'last_30') {
      const start = new Date();
      start.setDate(today.getDate() - 30);
      setStartDate(start.toISOString().split('T')[0]);
      setEndDate(todayStr);
    } else if (range === 'this_year') {
      const start = new Date(today.getFullYear(), 0, 1);
      setStartDate(start.toISOString().split('T')[0]);
      setEndDate(todayStr);
    } else if (range === 'all') {
      setStartDate('2020-01-01');
      setEndDate(todayStr);
    }
  };

  const getDayKey = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr.substring(0, 10);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    } catch {
      return dateStr.substring(0, 10);
    }
  };

  const getMonthKey = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr.substring(0, 7);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      return `${yyyy}-${mm}`;
    } catch {
      return dateStr.substring(0, 7);
    }
  };

  const getYearKey = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr.substring(0, 4);
      return String(d.getFullYear());
    } catch {
      return dateStr.substring(0, 4);
    }
  };

  interface BreakdownRow {
    period: string;
    label: string;
    buy: number;
    sell: number;
    otherIncome: number;
    expenses: number;
    profit: number;
  }

  const computeBreakdowns = (tab: 'daily' | 'monthly' | 'yearly'): BreakdownRow[] => {
    const map: Record<string, { buy: number; sell: number; otherIncome: number; expenses: number }> = {};

    const getKey = (dateStr: string) => {
      if (!dateStr) return 'Unknown';
      if (tab === 'daily') return getDayKey(dateStr);
      if (tab === 'monthly') return getMonthKey(dateStr);
      return getYearKey(dateStr);
    };

    filteredSales.forEach((s) => {
      const key = getKey(s.sale_date);
      if (!map[key]) map[key] = { buy: 0, sell: 0, otherIncome: 0, expenses: 0 };
      map[key].sell += Number(s.total_amount || 0);
    });

    filteredPurchases.forEach((p) => {
      const key = getKey(p.purchase_date);
      if (!map[key]) map[key] = { buy: 0, sell: 0, otherIncome: 0, expenses: 0 };
      map[key].buy += Number(p.total_amount || 0);
    });

    filteredExpenses.forEach((e) => {
      const key = getKey(e.date);
      if (!map[key]) map[key] = { buy: 0, sell: 0, otherIncome: 0, expenses: 0 };
      map[key].expenses += Number(e.amount || 0);
    });

    filteredIncome.forEach((i) => {
      const key = getKey(i.date);
      if (!map[key]) map[key] = { buy: 0, sell: 0, otherIncome: 0, expenses: 0 };
      map[key].otherIncome += Number(i.amount || 0);
    });

    const rows: BreakdownRow[] = Object.keys(map).map((key) => {
      const data = map[key];
      const profit = (data.sell + data.otherIncome) - (data.buy + data.expenses);
      
      let label = key;
      if (tab === 'daily' && key !== 'Unknown') {
        try {
          const parts = key.split('-');
          if (parts.length === 3) {
            const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
            label = d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
          }
        } catch {}
      } else if (tab === 'monthly' && key !== 'Unknown') {
        try {
          const parts = key.split('-');
          if (parts.length === 2) {
            const d = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
            label = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
          }
        } catch {}
      }

      return {
        period: key,
        label,
        buy: data.buy,
        sell: data.sell,
        otherIncome: data.otherIncome,
        expenses: data.expenses,
        profit
      };
    });

    return rows.sort((a, b) => b.period.localeCompare(a.period));
  };

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [s, p, e, i] = await Promise.all([
          fetchSales(),
          fetchPurchases(),
          fetchExpenses(),
          fetchIncome()
        ]);
        setSales(s);
        setPurchases(p);
        setExpenses(e);
        setIncome(i);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Filter lists by date
  const isWithinRange = (dateStr: string) => {
    const date = new Date(dateStr);
    const start = new Date(startDate);
    const end = new Date(endDate);
    // set times to midnight for accurate comparison
    date.setHours(0,0,0,0);
    start.setHours(0,0,0,0);
    end.setHours(0,0,0,0);
    return date >= start && date <= end;
  };

  const filteredSales = sales.filter((s) => isWithinRange(s.sale_date));
  const filteredPurchases = purchases.filter((p) => isWithinRange(p.purchase_date));
  const filteredExpenses = expenses.filter((e) => isWithinRange(e.date));
  const filteredIncome = income.filter((i) => isWithinRange(i.date));

  // Calculations
  const salesSum = filteredSales.reduce((sum, s) => sum + Number(s.total_amount), 0);
  const otherIncomeSum = filteredIncome.reduce((sum, i) => sum + Number(i.amount), 0);
  const purchasesSum = filteredPurchases.reduce((sum, p) => sum + Number(p.total_amount), 0);
  const expensesSum = filteredExpenses.reduce((sum, e) => sum + Number(e.amount), 0);

  const totalRevenue = salesSum + otherIncomeSum;
  const totalCost = purchasesSum + expensesSum;
  const netProfit = totalRevenue - totalCost;

  return (
    <div className="space-y-6">
      
      {/* Date filter bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-slate-100 p-4 rounded-2xl shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">From Date</label>
            <input
              id="report_start_date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-xs font-semibold px-3 py-1.5 rounded-xl text-slate-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">To Date</label>
            <input
              id="report_end_date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-xs font-semibold px-3 py-1.5 rounded-xl text-slate-600 focus:outline-none"
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-1.5 pt-4 lg:pt-4 sm:pt-0">
            <button
              onClick={() => setQuickRange('today')}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-100 transition active:scale-95"
            >
              Today
            </button>
            <button
              onClick={() => setQuickRange('this_month')}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-100 transition active:scale-95"
            >
              This Month
            </button>
            <button
              onClick={() => setQuickRange('last_30')}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-100 transition active:scale-95"
            >
              30 Days
            </button>
            <button
              onClick={() => setQuickRange('this_year')}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-100 transition active:scale-95"
            >
              This Year
            </button>
            <button
              onClick={() => setQuickRange('all')}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-100 transition active:scale-95"
            >
              All Time
            </button>
          </div>
        </div>
        
        <div className="text-xs font-bold text-slate-400">
          Selected Range Report
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : (
        
        <div className="space-y-6">
          
          {/* Bento summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Sales Revenue</span>
              </div>
              <h3 className="text-xl font-bold text-slate-800">৳ {salesSum.toLocaleString()}</h3>
              <p className="text-[10px] text-slate-400 mt-1 font-medium">From {filteredSales.length} invoice checkouts</p>
            </div>

            <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Other Income</span>
              </div>
              <h3 className="text-xl font-bold text-slate-800">৳ {otherIncomeSum.toLocaleString()}</h3>
              <p className="text-[10px] text-slate-400 mt-1 font-medium">From {filteredIncome.length} service logs</p>
            </div>

            <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Product Purchases</span>
              </div>
              <h3 className="text-xl font-bold text-slate-800">৳ {purchasesSum.toLocaleString()}</h3>
              <p className="text-[10px] text-slate-400 mt-1 font-medium">From {filteredPurchases.length} restock bills</p>
            </div>

            <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
                  <FileMinus className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Operational Costs</span>
              </div>
              <h3 className="text-xl font-bold text-slate-800">৳ {expensesSum.toLocaleString()}</h3>
              <p className="text-[10px] text-slate-400 mt-1 font-medium">From {filteredExpenses.length} expense logs</p>
            </div>

          </div>

          {/* Combined profit statement */}
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
            <h2 className="font-bold text-slate-800 text-base mb-4">Statement of Profit & Loss</h2>

            <div className="divide-y divide-slate-100 text-sm">
              
              <div className="py-3 flex justify-between font-semibold text-slate-700">
                <span>Revenue channels:</span>
                <span>৳ {totalRevenue.toLocaleString()}</span>
              </div>
              
              <div className="pl-4 py-2 flex justify-between text-xs text-slate-500">
                <span>- Mobile retail sales</span>
                <span>৳ {salesSum.toLocaleString()}</span>
              </div>

              <div className="pl-4 py-2 flex justify-between text-xs text-slate-500">
                <span>- Secondary repair & servicing revenues</span>
                <span>৳ {otherIncomeSum.toLocaleString()}</span>
              </div>

              <div className="py-3 flex justify-between font-semibold text-slate-700">
                <span>Cost / Outgoings:</span>
                <span>৳ {totalCost.toLocaleString()}</span>
              </div>

              <div className="pl-4 py-2 flex justify-between text-xs text-slate-500">
                <span>- Restocking stock purchases</span>
                <span>৳ {purchasesSum.toLocaleString()}</span>
              </div>

              <div className="pl-4 py-2 flex justify-between text-xs text-slate-500">
                <span>- Operating shop expenses (rents, bills)</span>
                <span>৳ {expensesSum.toLocaleString()}</span>
              </div>

              <div className={`py-4 flex justify-between font-extrabold text-base border-t border-slate-200 mt-4 ${
                netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
              }`}>
                <span>Net Operating Profit / Loss:</span>
                <span className="font-mono">৳ {netProfit.toLocaleString()}</span>
              </div>

            </div>

          </div>

          {/* Periodic Performance Breakdowns */}
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="font-bold text-slate-800 text-base">Periodic Performance Breakdown</h2>
                <p className="text-xs text-slate-400 mt-0.5">Chronological summary of your business outlays and profits</p>
              </div>

              {/* Tabs */}
              <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1">
                <button
                  onClick={() => setBreakdownTab('daily')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    breakdownTab === 'daily'
                      ? 'bg-white text-slate-800 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Daily</span>
                </button>
                <button
                  onClick={() => setBreakdownTab('monthly')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    breakdownTab === 'monthly'
                      ? 'bg-white text-slate-800 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span>Monthly</span>
                </button>
                <button
                  onClick={() => setBreakdownTab('yearly')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    breakdownTab === 'yearly'
                      ? 'bg-white text-slate-800 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Yearly</span>
                </button>
              </div>
            </div>

            {/* Breakdown Table */}
            <div className="border border-slate-100 rounded-2xl overflow-hidden bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/70 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-3 px-4">Period</th>
                      <th className="py-3 px-4 text-right">Product Buy (Purchases)</th>
                      <th className="py-3 px-4 text-right">Product Sell (Sales)</th>
                      <th className="py-3 px-4 text-right">Other Income</th>
                      <th className="py-3 px-4 text-right">Expenses</th>
                      <th className="py-3 px-4 text-right">Net Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-xs font-medium">
                    {computeBreakdowns(breakdownTab).length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400 font-semibold bg-slate-50/20">
                          No transactions found for this period. Try adjusting your date filters.
                        </td>
                      </tr>
                    ) : (
                      computeBreakdowns(breakdownTab).map((row, idx) => {
                        const isProfit = row.profit >= 0;
                        return (
                          <tr key={idx} className="hover:bg-slate-50/40 transition duration-100">
                            <td className="py-3.5 px-4 text-slate-700 font-bold">{row.label}</td>
                            <td className="py-3.5 px-4 text-right font-bold text-rose-600/90">
                              {row.buy > 0 ? `৳ ${row.buy.toLocaleString()}` : '—'}
                            </td>
                            <td className="py-3.5 px-4 text-right font-bold text-emerald-600/90">
                              {row.sell > 0 ? `৳ ${row.sell.toLocaleString()}` : '—'}
                            </td>
                            <td className="py-3.5 px-4 text-right font-semibold text-blue-600/90">
                              {row.otherIncome > 0 ? `৳ ${row.otherIncome.toLocaleString()}` : '—'}
                            </td>
                            <td className="py-3.5 px-4 text-right font-semibold text-amber-600/90">
                              {row.expenses > 0 ? `৳ ${row.expenses.toLocaleString()}` : '—'}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <span className={`inline-flex items-center gap-1 font-extrabold px-2.5 py-1 rounded-xl font-mono ${
                                isProfit ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50/80 text-rose-700'
                              }`}>
                                {isProfit ? '+' : ''}৳ {row.profit.toLocaleString()}
                                {isProfit ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

        </div>

      )}

    </div>
  );
}
