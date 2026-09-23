import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminDataProvider, useAdminData } from './context/AdminDataContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { ToastContainer } from './components/common/ToastContainer';
import { DashboardPage } from './components/pages/DashboardPage';
import { ProductsPage } from './components/pages/ProductsPage';
import { ServicesComplaintPage } from './components/pages/ServicesComplaintPage';
import { OrdersPage } from './components/pages/OrdersPage';
import { CustomersPage } from './components/pages/CustomersPage';
import { PaymentsPage } from './components/pages/PaymentsPage';
import { ExpensesPage } from './components/pages/ExpensesPage';
import { InventoryPage } from './components/pages/InventoryPage';
import { SuppliersPage } from './components/pages/SuppliersPage';
import { PurchasesPage } from './components/pages/PurchasesPage';
import { TechniciansPage } from './components/pages/TechniciansPage';
import { NotificationsPage } from './components/pages/NotificationsPage';
import { ReportsPage } from './components/pages/ReportsPage';
import { SettingsPage } from './components/pages/SettingsPage';
import { StaffManagementPage } from './components/pages/StaffManagementPage';
import { AuditLogsPage } from './components/pages/AuditLogsPage';
import { CustomerLedgerPage } from './components/pages/CustomerLedgerPage';
import { AMCPage } from './components/pages/AMCPage';
import { AndroidCustomerAppSimulator } from './components/mobile/AndroidCustomerAppSimulator';
import { AccessDeniedGuard } from './components/common/AccessDeniedGuard';
import { mapNavigationSectionToModule } from './utils/permissionUtils';
import { Shield, Loader2 } from 'lucide-react';

const AdminPortalContent: React.FC = () => {
  const { activeSection, setActiveSection } = useAdminData();
  const { isSuperAdmin, hasPermission, isAuthReady, isLoading: isAuthLoading } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Quick Action Modal states triggered from Header buttons
  const [isHeaderAddProductOpen, setIsHeaderAddProductOpen] = useState(false);
  const [isHeaderNewOrderOpen, setIsHeaderNewOrderOpen] = useState(false);

  // Auto-redirect to first accessible section if current section is restricted on login/role change
  React.useEffect(() => {
    if (!isAuthReady || isAuthLoading) return;
    const requiredModule = mapNavigationSectionToModule(activeSection);
    if (requiredModule && !hasPermission(requiredModule, 'view')) {
      if (hasPermission('dashboard', 'view')) {
        setActiveSection('Dashboard');
      } else if (hasPermission('orders', 'view')) {
        setActiveSection('Orders');
      } else if (hasPermission('payments', 'view')) {
        setActiveSection('Payments');
      } else if (hasPermission('audit_logs', 'view')) {
        setActiveSection('Audit Logs');
      } else if (hasPermission('products', 'view')) {
        setActiveSection('Products');
      }
    }
  }, [activeSection, hasPermission, isAuthReady, isAuthLoading, setActiveSection]);

  const handleOpenAddProduct = () => {
    setIsHeaderAddProductOpen(true);
  };

  const handleOpenNewOrder = () => {
    setIsHeaderNewOrderOpen(true);
  };

  // Wait for Firebase onAuthStateChanged before rendering admin portal or attaching subscriptions
  if (!isAuthReady || isAuthLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white p-6">
        <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/30 mb-4 animate-pulse">
          <Shield className="w-8 h-8 text-white" />
        </div>
        <h2 className="text-xl font-bold tracking-tight text-white">HOMOTOZ Staff & Admin Portal</h2>
        <p className="text-xs text-slate-400 mt-2 flex items-center gap-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400" />
          Restoring authenticated staff session...
        </p>
      </div>
    );
  }

  const renderActiveSection = () => {
    const requiredModule = mapNavigationSectionToModule(activeSection);
    
    // Check permission guard
    if (requiredModule && !hasPermission(requiredModule, 'view')) {
      return (
        <AccessDeniedGuard 
          module={requiredModule} 
          onNavigateHome={() => setActiveSection('Dashboard')} 
        />
      );
    }

    switch (activeSection) {
      case 'Dashboard':
        return (
          <DashboardPage
            onOpenCreateOrder={handleOpenNewOrder}
            onOpenAddProduct={handleOpenAddProduct}
          />
        );
      case 'Products':
        return (
          <ProductsPage
            isAddModalOpenFromOutside={isHeaderAddProductOpen}
            onCloseAddModalOutside={() => setIsHeaderAddProductOpen(false)}
          />
        );
      case 'Inventory':
      case 'inventory':
        return (
          <InventoryPage
            onNavigateToPurchases={() => setActiveSection('Purchases')}
          />
        );
      case 'Suppliers':
      case 'suppliers':
        return (
          <SuppliersPage
            onNavigateToPurchases={() => setActiveSection('Purchases')}
          />
        );
      case 'Purchases':
      case 'purchases':
        return <PurchasesPage />;
      case 'Services & Complaint':
        return <ServicesComplaintPage />;
      case 'AMC Subscriptions':
      case 'AMC':
      case 'Subscriptions':
      case 'amc':
      case 'amc_subscriptions':
      case 'amc_plans':
        return <AMCPage />;
      case 'Orders':
        return (
          <OrdersPage
            isCreateModalOpenFromOutside={isHeaderNewOrderOpen}
            onCloseCreateModalOutside={() => setIsHeaderNewOrderOpen(false)}
          />
        );
      case 'Customers':
        return <CustomersPage />;
      case 'Customer Ledger':
      case 'customer_ledger':
      case 'ledger':
      case 'receivables':
      case 'payables':
        return <CustomerLedgerPage />;
      case 'Payments':
        return <PaymentsPage />;
      case 'Expenses':
      case 'expenses':
        return <ExpensesPage />;
      case 'Technicians':
        return <TechniciansPage />;
      case 'Notifications':
      case 'notifications':
        return <NotificationsPage />;
      case 'Android App':
      case 'android_app':
        return <AndroidCustomerAppSimulator isStandalone={true} />;
      case 'Reports':
        return <ReportsPage />;
      case 'Staff':
        return <StaffManagementPage />;
      case 'Audit Logs':
        return <AuditLogsPage />;
      case 'Settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-100 text-slate-900 font-sans antialiased overflow-hidden">
      {/* Navigation Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 h-screen overflow-hidden transition-all duration-300 ${
          sidebarCollapsed ? 'ml-20' : 'ml-64'
        }`}
      >
        {/* Top Header Bar */}
        <Header
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          onOpenCreateOrder={handleOpenNewOrder}
          onOpenAddProduct={handleOpenAddProduct}
        />

        {/* Dynamic Scrollable Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 bg-slate-100">
          <div className="max-w-7xl mx-auto pb-12">
            {renderActiveSection()}
          </div>
        </main>
      </div>

      {/* Toast Notification Container */}
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AdminDataProvider>
        <AdminPortalContent />
      </AdminDataProvider>
    </AuthProvider>
  );
}
