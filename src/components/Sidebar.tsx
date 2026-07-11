import { useState, useEffect } from 'react';
import { fetchShopInfos } from '../lib/db';
import { 
  LayoutDashboard,
  Grid,
  Smartphone,
  ShoppingCart,
  TrendingUp,
  Users,
  Truck,
  FileMinus,
  DollarSign,
  FileText,
  History,
  BarChart3,
  Settings,
  ChevronRight,
  Menu,
  X,
  Layers
} from 'lucide-react';

export type TabName =
  | 'Dashboard'
  | 'Categories'
  | 'Products'
  | 'Purchase'
  | 'Purchase & Stock'
  | 'Sales'
  | 'Customers'
  | 'Suppliers'
  | 'Expenses'
  | 'Income'
  | 'Invoice'
  | 'History'
  | 'Reports'
  | 'Settings';

interface SidebarProps {
  activeTab: TabName;
  setActiveTab: (tab: TabName) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export default function Sidebar({ activeTab, setActiveTab, isOpen, setIsOpen }: SidebarProps) {
  const [shopName, setShopName] = useState('SINTHIYA');
  const [shopSub, setShopSub] = useState('Mobile Shop');

  useEffect(() => {
    async function loadShop() {
      try {
        const shops = await fetchShopInfos();
        if (shops && shops.length > 0) {
          const mainShop = shops[0];
          if (mainShop.name) {
            const parts = mainShop.name.trim().split(' ');
            const first = parts[0];
            const rest = parts.slice(1).join(' ') || 'Mobile Shop';
            setShopName(first.toUpperCase());
            setShopSub(rest);
          }
        }
      } catch (err) {
        console.error('Error loading shop in sidebar:', err);
      }
    }
    loadShop();
  }, []);

  const menuItems = [
    { name: 'Dashboard' as TabName, icon: LayoutDashboard },
    { name: 'Categories' as TabName, icon: Grid },
    { name: 'Purchase & Stock' as TabName, icon: Layers },
    { name: 'Sales' as TabName, icon: TrendingUp },
    { name: 'Customers' as TabName, icon: Users },
    { name: 'Suppliers' as TabName, icon: Truck },
    { name: 'Expenses' as TabName, icon: FileMinus },
    { name: 'Income' as TabName, icon: DollarSign },
    { name: 'Invoice' as TabName, icon: FileText },
    { name: 'History' as TabName, icon: History },
    { name: 'Reports' as TabName, icon: BarChart3 },
    { name: 'Settings' as TabName, icon: Settings },
  ];

  return (
    <>
      {/* Mobile Toggle Overlay */}
      {isOpen && (
        <div
          id="sidebar_overlay"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-slate-900/60 z-40 lg:hidden backdrop-blur-sm transition-opacity"
        />
      )}

      <aside
        id="app_sidebar"
        className={`fixed top-0 left-0 bottom-0 w-64 bg-slate-950 border-r border-slate-900 z-50 flex flex-col justify-between transition-transform duration-300 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Branding Section */}
        <div>
          <div className="h-16 flex items-center justify-between px-6 border-b border-slate-900">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-500/20 font-bold text-lg select-none uppercase">
                {shopName[0] || 'S'}
              </div>
              <div>
                <h1 className="font-bold text-slate-100 tracking-tight leading-tight uppercase truncate max-w-[120px]" title={shopName}>
                  {shopName}
                </h1>
                <span className="text-[10px] text-slate-500 font-medium block truncate max-w-[120px]" title={shopSub}>
                  {shopSub}
                </span>
              </div>
            </div>
            
            <button
              id="close_sidebar_mobile"
              onClick={() => setIsOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5 overflow-y-auto max-h-[calc(100vh-10rem)] scrollbar-thin scrollbar-thumb-slate-800">
            {menuItems.map((item) => {
              const IconComponent = item.icon;
              const isActive = activeTab === item.name;

              return (
                <button
                  key={item.name}
                  id={`nav_link_${item.name.toLowerCase()}`}
                  onClick={() => {
                    setActiveTab(item.name);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-200 text-left ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10 font-medium'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <IconComponent className={`w-5 h-5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span className="text-[14px]">{item.name}</span>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Profile Section at Bottom */}
        <div className="p-4 border-t border-slate-900 bg-slate-950/60">
          <div className="flex items-center justify-between bg-slate-900/50 p-3 rounded-xl border border-slate-900">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center font-bold text-slate-300 border border-slate-700">
                  SA
                </div>
                <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-slate-950" />
              </div>
              <div className="truncate">
                <h3 className="text-xs font-semibold text-slate-200 truncate">Super Admin</h3>
                <span className="text-[10px] text-slate-500 block">Administrator</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-600" />
          </div>
        </div>
      </aside>
    </>
  );
}
