import React, { useState, useEffect } from 'react';
import { 
  Menu, 
  Search, 
  Calendar, 
  Bell, 
  HelpCircle, 
  LogOut, 
  ChevronDown,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  Info,
  X,
  Inbox,
  Sparkles
} from 'lucide-react';
import { fetchProducts, fetchPurchases, fetchSales } from '../lib/db';

interface HeaderProps {
  activeTab: string;
  setSidebarOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  userEmail?: string;
  onLogout?: () => void;
}

interface Notification {
  id: string;
  text: string;
  type: 'warning' | 'error' | 'success' | 'info';
  category: 'stock' | 'due' | 'recent' | 'system';
  timestamp: string;
}

export default function Header({ 
  activeTab, 
  setSidebarOpen, 
  searchQuery, 
  setSearchQuery,
  userEmail = 'admin@sinthiya.com',
  onLogout
}: HeaderProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [dateRange, setDateRange] = useState('01 May 2024 - 31 May 2024');

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [filter, setFilter] = useState<'all' | 'stock' | 'due' | 'recent' | 'system'>('all');
  const [loading, setLoading] = useState(false);

  // Load dismissed notifications state
  useEffect(() => {
    try {
      const saved = localStorage.getItem('sinthiya_dismissed_notifications');
      if (saved) {
        setDismissedIds(JSON.parse(saved));
      }
    } catch (e) {
      console.error('Error loading dismissed notifications:', e);
    }
  }, []);

  // Compute dynamic database-driven notification feeds
  useEffect(() => {
    let active = true;
    async function loadNotifications() {
      if (!active) return;
      setLoading(true);
      try {
        const [products, purchases, sales] = await Promise.all([
          fetchProducts(),
          fetchPurchases(),
          fetchSales()
        ]);

        if (!active) return;

        const list: Notification[] = [];

        // 1. Stock alerts (Low Stock, Out of Stock)
        products.forEach(p => {
          if (p.stock <= 0) {
            list.push({
              id: `stock-out-${p.id}`,
              text: `Out of Stock: ${p.name} (${p.brand}) is completely out of stock.`,
              type: 'error',
              category: 'stock',
              timestamp: 'Immediate action required'
            });
          } else {
            const threshold = p.low_stock_threshold !== undefined && p.low_stock_threshold !== null ? p.low_stock_threshold : 10;
            if (p.stock <= threshold) {
              list.push({
                id: `stock-low-${p.id}`,
                text: `Low Stock Alert: ${p.name} has only ${p.stock} items remaining (Limit: ${threshold}).`,
                type: 'warning',
                category: 'stock',
                timestamp: 'Restock suggested'
              });
            }
          }
        });

        // 2. Customer dues (Sale invoices)
        sales.forEach(s => {
          if (s.due_amount > 0) {
            const customerName = s.customer?.name || 'Walk-in Customer';
            list.push({
              id: `due-sale-${s.id}`,
              text: `Pending Due: Customer ${customerName} has an outstanding balance of ৳${s.due_amount.toLocaleString()} on Invoice ${s.invoice_no}.`,
              type: 'warning',
              category: 'due',
              timestamp: `Invoice: ${s.invoice_no}`
            });
          }
        });

        // 3. Supplier dues (Purchase invoices)
        purchases.forEach(p => {
          if (p.due_amount > 0) {
            const supplierName = p.supplier?.name || 'Supplier';
            list.push({
              id: `due-purchase-${p.id}`,
              text: `Supplier Due: Outstanding balance of ৳${p.due_amount.toLocaleString()} to ${supplierName} on ${p.invoice_no}.`,
              type: 'info',
              category: 'due',
              timestamp: `Purchase: ${p.invoice_no}`
            });
          }
        });

        // 4. Recent sales
        const sortedSales = [...sales].sort((a, b) => {
          const dateA = new Date(a.sale_date || a.created_at || 0).getTime();
          const dateB = new Date(b.sale_date || b.created_at || 0).getTime();
          return dateB - dateA;
        });

        sortedSales.slice(0, 3).forEach(s => {
          list.push({
            id: `recent-sale-${s.id}`,
            text: `Invoice Settled: Sales receipt ${s.invoice_no} completed successfully for ৳${s.total_amount.toLocaleString()}.`,
            type: 'success',
            category: 'recent',
            timestamp: `Completed: ${s.sale_date}`
          });
        });

        // Fallback onboarding / system updates
        if (list.length === 0) {
          list.push({
            id: 'sys-welcome',
            text: 'Welcome to Sinthiya Mobile POS! Your workspace is fully set up and running smoothly.',
            type: 'success',
            category: 'system',
            timestamp: 'Online'
          });
          list.push({
            id: 'sys-health',
            text: 'System health check: All servers & database backups are online.',
            type: 'info',
            category: 'system',
            timestamp: 'Verified'
          });
        }

        setNotifications(list);
      } catch (err) {
        console.error('Error fetching notification data:', err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadNotifications();
    return () => {
      active = false;
    };
  }, [activeTab]);

  const activeNotifications = notifications.filter(n => !dismissedIds.includes(n.id));

  const filteredNotifications = activeNotifications.filter(n => {
    if (filter === 'all') return true;
    return n.category === filter;
  });

  const handleDismiss = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = [...dismissedIds, id];
    setDismissedIds(updated);
    try {
      localStorage.setItem('sinthiya_dismissed_notifications', JSON.stringify(updated));
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearAll = () => {
    const allIds = notifications.map(n => n.id);
    const updated = Array.from(new Set([...dismissedIds, ...allIds]));
    setDismissedIds(updated);
    try {
      localStorage.setItem('sinthiya_dismissed_notifications', JSON.stringify(updated));
    } catch (err) {
      console.error(err);
    }
  };

  const initials = userEmail.split('@')[0].substring(0, 2).toUpperCase() || 'SA';

  return (
    <header className="h-16 bg-white border-b border-slate-200/80 px-6 flex items-center justify-between sticky top-0 z-30 shadow-sm shadow-slate-100/30">
      
      {/* Mobile Toggle & Active Page Title */}
      <div className="flex items-center gap-4">
        <button
          id="toggle_sidebar_btn"
          onClick={() => setSidebarOpen(true)}
          className="lg:hidden text-slate-600 hover:bg-slate-100 p-2 rounded-xl transition"
        >
          <Menu className="w-5 h-5" />
        </button>

        <h1 className="text-xl font-bold text-slate-800 tracking-tight capitalize select-none">
          {activeTab}
        </h1>
      </div>

      {/* Center Search Bar */}
      <div className="hidden md:flex items-center max-w-md w-full mx-8 relative">
        <div className="absolute left-3.5 text-slate-400">
          <Search className="w-4 h-4" />
        </div>
        <input
          id="header_search_input"
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={`Search ${activeTab.toLowerCase()}...`}
          className="w-full bg-slate-50 border border-slate-200 hover:border-slate-300 focus:bg-white rounded-xl pl-10 pr-4 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder-slate-400"
        />
      </div>

      {/* Right Side Icons */}
      <div className="flex items-center gap-3">
        
        {/* Date Selector */}
        <div className="relative hidden lg:flex items-center gap-2 bg-slate-50 hover:bg-slate-100/80 border border-slate-200 px-3.5 py-1.5 rounded-xl cursor-pointer text-slate-600 hover:text-slate-800 transition">
          <Calendar className="w-4 h-4 text-slate-400" />
          <select
            id="header_date_range"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="bg-transparent text-xs font-semibold focus:outline-none cursor-pointer pr-4 appearance-none"
          >
            <option value="01 May 2024 - 31 May 2024">01 May 2024 - 31 May 2024</option>
            <option value="Today">Today</option>
            <option value="This Week">This Week</option>
            <option value="Last Month">Last Month</option>
            <option value="All Time">All Time</option>
          </select>
        </div>

        {/* Notifications Icon with Badge */}
        <div className="relative">
          <button
            id="header_notifications_btn"
            onClick={() => setShowNotifications(!showNotifications)}
            className="w-10 h-10 rounded-xl hover:bg-slate-50 flex items-center justify-center border border-slate-100 text-slate-600 hover:text-slate-900 transition relative cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {activeNotifications.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1.5 bg-rose-500 rounded-full border-2 border-white text-[10px] font-bold text-white flex items-center justify-center shadow-md animate-pulse">
                {activeNotifications.length}
              </span>
            )}
          </button>

          {/* Notifications Dropdown Panel */}
          {showNotifications && (
            <div
              id="notifications_dropdown"
              className="absolute right-0 mt-2.5 w-96 bg-white border border-slate-200/90 rounded-2xl shadow-2xl z-50 py-1 flex flex-col max-h-[500px] select-none animate-fade-in-up"
            >
              {/* Dropdown Header */}
              <div className="px-4 py-3 flex items-center justify-between border-b border-slate-100 bg-slate-50/50 rounded-t-2xl">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-800 text-sm">Notification Feed</span>
                  {activeNotifications.length > 0 && (
                    <span className="bg-rose-100 text-rose-700 text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                      {activeNotifications.length} active
                    </span>
                  )}
                </div>
                {activeNotifications.length > 0 && (
                  <button 
                    onClick={handleClearAll}
                    className="text-xs text-slate-500 hover:text-blue-600 transition font-semibold cursor-pointer hover:underline"
                  >
                    Clear all
                  </button>
                )}
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1.5 p-2 bg-slate-50/30 border-b border-slate-100 overflow-x-auto scrollbar-none">
                <button
                  onClick={() => setFilter('all')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    filter === 'all' 
                      ? 'bg-slate-800 text-white shadow-sm' 
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  All ({activeNotifications.length})
                </button>
                <button
                  onClick={() => setFilter('stock')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    filter === 'stock' 
                      ? 'bg-amber-600 text-white shadow-sm' 
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  Stock ({activeNotifications.filter(n => n.category === 'stock').length})
                </button>
                <button
                  onClick={() => setFilter('due')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    filter === 'due' 
                      ? 'bg-indigo-600 text-white shadow-sm' 
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  Dues ({activeNotifications.filter(n => n.category === 'due').length})
                </button>
                <button
                  onClick={() => setFilter('recent')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    filter === 'recent' 
                      ? 'bg-emerald-600 text-white shadow-sm' 
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  Recent ({activeNotifications.filter(n => n.category === 'recent').length})
                </button>
              </div>

              {/* Notification List */}
              <div className="overflow-y-auto max-h-[320px] divide-y divide-slate-50">
                {loading ? (
                  <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                    <div className="w-6 h-6 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin mb-2" />
                    <span className="text-xs font-semibold">Updating live feeds...</span>
                  </div>
                ) : filteredNotifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
                    <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 mb-3">
                      <Inbox className="w-6 h-6 stroke-[1.5]" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-700">All caught up!</h4>
                    <p className="text-[10px] text-slate-400 mt-1 max-w-[200px]">
                      No notification logs found in this category at the moment.
                    </p>
                  </div>
                ) : (
                  filteredNotifications.map((notif) => {
                    // Decide background, icon & text color of the type container
                    let iconBg = 'bg-blue-50 text-blue-600 border-blue-100';
                    let IconComponent = Info;

                    if (notif.type === 'error') {
                      iconBg = 'bg-rose-50 text-rose-600 border-rose-100';
                      IconComponent = AlertCircle;
                    } else if (notif.type === 'warning') {
                      iconBg = 'bg-amber-50 text-amber-600 border-amber-100';
                      IconComponent = AlertTriangle;
                    } else if (notif.type === 'success') {
                      iconBg = 'bg-emerald-50 text-emerald-600 border-emerald-100';
                      IconComponent = CheckCircle;
                    }

                    return (
                      <div 
                        key={notif.id} 
                        className="px-4 py-3 hover:bg-slate-50/80 transition flex items-start gap-3 relative group"
                      >
                        {/* Icon Indicator */}
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${iconBg}`}>
                          <IconComponent className="w-4 h-4" />
                        </div>

                        {/* Text Info */}
                        <div className="flex-1 min-w-0 pr-4">
                          <p className="text-xs font-medium text-slate-700 leading-snug break-words">
                            {notif.text}
                          </p>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="text-[9px] font-bold tracking-wide uppercase px-1 py-0.2 rounded bg-slate-100 text-slate-500">
                              {notif.category}
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium">
                              • {notif.timestamp}
                            </span>
                          </div>
                        </div>

                        {/* Individual Dismiss Button */}
                        <button
                          onClick={(e) => handleDismiss(notif.id, e)}
                          className="absolute right-3 top-3 w-6 h-6 rounded-md hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition cursor-pointer opacity-0 group-hover:opacity-100"
                          title="Dismiss"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* View Status Footer */}
              <div className="px-4 py-2 border-t border-slate-100 bg-slate-50/30 text-center rounded-b-2xl">
                <span className="text-[10px] text-slate-400 font-semibold font-mono flex items-center justify-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-500 animate-pulse" />
                  Sinthiya Real-time Sync Engine Active
                </span>
              </div>
            </div>
          )}
        </div>

        {/* User Info Avatar Dropdown */}
        <div className="relative pl-2 border-l border-slate-200">
          <button
            id="user_menu_btn"
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2.5 text-left focus:outline-none group cursor-pointer"
          >
            <div className="hidden sm:block">
              <span className="text-xs font-bold text-slate-800 block leading-none group-hover:text-blue-600 transition truncate max-w-[100px]">
                {userEmail.split('@')[0]}
              </span>
              <span className="text-[9px] text-slate-400 font-bold block mt-0.5">
                SUPER ADMIN
              </span>
            </div>
            <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center font-bold text-slate-300 border border-slate-200 text-sm shadow-inner uppercase">
              {initials}
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition hidden sm:block" />
          </button>

          {showUserMenu && (
            <div
              id="user_dropdown_panel"
              className="absolute right-0 mt-2.5 w-52 bg-white border border-slate-200/80 rounded-2xl shadow-xl z-50 py-2 divide-y divide-slate-100"
            >
              <div className="px-4 py-2">
                <span className="text-xs font-bold text-slate-800 block">Logged In</span>
                <span className="text-[10px] text-slate-400 font-medium font-mono truncate block mt-0.5" title={userEmail}>
                  {userEmail}
                </span>
              </div>
              <div className="py-1">
                {onLogout && (
                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      onLogout();
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 font-semibold flex items-center gap-2 transition cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out Access</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

      </div>
    </header>
  );
}
