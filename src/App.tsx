import { useState, useEffect } from 'react';
import Sidebar, { TabName } from './components/Sidebar';
import Header from './components/Header';
import SupabaseConnectGuide from './components/SupabaseConnectGuide';
import LoginView from './components/LoginView';
import DashboardView from './components/DashboardView';
import CategoriesView from './components/CategoriesView';
import ProductsView from './components/ProductsView';
import PurchaseView from './components/PurchaseView';
import PurchaseStockView from './components/PurchaseStockView';
import SalesView from './components/SalesView';
import CustomersView from './components/CustomersView';
import SuppliersView from './components/SuppliersView';
import ExpensesView from './components/ExpensesView';
import IncomeView from './components/IncomeView';
import InvoiceView from './components/InvoiceView';
import HistoryView from './components/HistoryView';
import ReportsView from './components/ReportsView';
import SettingsView from './components/SettingsView';
import { getSupabaseCredentials } from './lib/supabase';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabName>('Dashboard');
  const [purchaseStockSubTab, setPurchaseStockSubTab] = useState<'stock' | 'purchase'>('stock');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [hasCredentials, setHasCredentials] = useState(false);
  
  // Login Session state
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState('');

  // Invoice navigation triggers
  const [invoiceType, setInvoiceType] = useState<'purchase' | 'sale' | null>(null);
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [autoDownload, setAutoDownload] = useState(false);

  // Parse print query parameters
  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isPrintView = params?.get('print') === 'true';
  const printType = params?.get('type') as 'purchase' | 'sale' | null;
  const printId = params?.get('id');
  const printTerms = params?.get('terms') || undefined;

  useEffect(() => {
    // Check if Supabase keys exist
    const { url, key } = getSupabaseCredentials();
    if (url && key) {
      setHasCredentials(true);
    }
    
    // Check session login
    const savedUser = sessionStorage.getItem('sinthiya_logged_in_user');
    if (savedUser) {
      setIsLoggedIn(true);
      setUserEmail(savedUser);
    }
  }, []);

  // Clear specific invoice states when navigating to other tabs
  useEffect(() => {
    if (activeTab !== 'Invoice') {
      setInvoiceType(null);
      setInvoiceId(null);
      setAutoDownload(false);
    }
  }, [activeTab]);

  const handleConnected = () => {
    setHasCredentials(true);
  };

  const handleLoginSuccess = (email: string) => {
    sessionStorage.setItem('sinthiya_logged_in_user', email);
    setUserEmail(email);
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    sessionStorage.removeItem('sinthiya_logged_in_user');
    setIsLoggedIn(false);
    setUserEmail('');
    setActiveTab('Dashboard');
  };

  const handleNavigateToInvoice = (type: 'purchase' | 'sale', id: string, shouldDownload = false) => {
    setInvoiceType(type);
    setInvoiceId(id);
    setAutoDownload(shouldDownload);
    setActiveTab('Invoice');
  };

  if (isPrintView) {
    return (
      <div className="min-h-screen bg-white p-4">
        <InvoiceView
          selectedInvoiceType={printType}
          selectedInvoiceId={printId}
          autoPrint={true}
          initialTerms={printTerms}
        />
      </div>
    );
  }

  if (!hasCredentials) {
    return <SupabaseConnectGuide onConnected={handleConnected} />;
  }

  if (!isLoggedIn) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  // Tab navigation handler with automatic subtab redirection for merged tabs
  const handleSetTab = (tab: TabName) => {
    if (tab === 'Products') {
      setActiveTab('Purchase & Stock');
      setPurchaseStockSubTab('stock');
    } else if (tab === 'Purchase') {
      setActiveTab('Purchase & Stock');
      setPurchaseStockSubTab('purchase');
    } else {
      setActiveTab(tab);
    }
  };

  // Render view depending on selected tab
  const renderView = () => {
    switch (activeTab) {
      case 'Dashboard':
        return <DashboardView onNavigateToTab={handleSetTab} />;
      case 'Categories':
        return <CategoriesView />;
      case 'Purchase & Stock':
        return (
          <PurchaseStockView
            onPrintInvoice={handleNavigateToInvoice}
            initialSubTab={purchaseStockSubTab}
          />
        );
      case 'Products':
        return (
          <PurchaseStockView
            onPrintInvoice={handleNavigateToInvoice}
            initialSubTab="stock"
          />
        );
      case 'Purchase':
        return (
          <PurchaseStockView
            onPrintInvoice={handleNavigateToInvoice}
            initialSubTab="purchase"
          />
        );
      case 'Sales':
        return <SalesView onPrintInvoice={handleNavigateToInvoice} />;
      case 'Customers':
        return <CustomersView />;
      case 'Suppliers':
        return <SuppliersView />;
      case 'Expenses':
        return <ExpensesView />;
      case 'Income':
        return <IncomeView />;
      case 'Invoice':
        return (
          <InvoiceView
            selectedInvoiceType={invoiceType}
            selectedInvoiceId={invoiceId}
            autoDownload={autoDownload}
            onDownloadComplete={() => setAutoDownload(false)}
          />
        );
      case 'History':
        return <HistoryView onViewInvoice={handleNavigateToInvoice} />;
      case 'Reports':
        return <ReportsView />;
      case 'Settings':
        return <SettingsView />;
      default:
        return <DashboardView onNavigateToTab={handleSetTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans">
      
      {/* Navigation Sidebar Drawer */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={(tab: TabName) => {
          handleSetTab(tab);
          // Reset invoice specific states when leaving invoice tab
          if (tab !== 'Invoice') {
            setInvoiceType(null);
            setInvoiceId(null);
          }
        }}
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
      />

      {/* Main Panel Content Area */}
      <div className="flex-1 lg:pl-64 min-h-screen flex flex-col">
        
        <Header
          activeTab={activeTab}
          setSidebarOpen={setSidebarOpen}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          userEmail={userEmail}
          onLogout={handleLogout}
        />

        <main className="p-6 flex-1 max-w-7xl w-full mx-auto pb-16 overflow-x-hidden">
          <div
            key={activeTab}
            className="w-full animate-fade-in-up"
          >
            {renderView()}
          </div>
        </main>

      </div>

    </div>
  );
}
