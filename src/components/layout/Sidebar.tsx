import React from 'react';
import { useAdminData, NavigationSection } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Package,
  Wrench,
  ShoppingBag,
  Users,
  CreditCard,
  UserCheck,
  BarChart3,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  UserCog,
  History,
  ChevronRight,
  Sparkles,
  Layers,
  Crown,
  Smartphone,
  Receipt,
  Boxes,
  Building2,
  ShoppingCart,
  FileSpreadsheet,
  BellRing
} from 'lucide-react';
import { mapNavigationSectionToModule } from '../../utils/permissionUtils';

interface SidebarProps {
  collapsed?: boolean;
  setCollapsed?: (collapsed: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed = false,
  setCollapsed = (_collapsed: boolean) => {}
}) => {
  const { 
    activeSection, 
    setActiveSection, 
    orders, 
    serviceComplaints, 
    lowStockProducts, 
    outOfStockProducts,
    amcRoutineDueCount = 0,
    amcRenewalDueCount = 0,
    amcMissedVisitsCount = 0
  } = useAdminData();
  const { currentUser, adminProfile, isSuperAdmin, hasPermission } = useAuth();

  const pendingOrdersCount = (orders || []).filter((o) => o.status === 'Pending' || o.status === 'Confirmed').length;
  const openComplaintsCount = (serviceComplaints || []).filter((c) => c.status === 'Open' || c.status === 'Technician Assigned').length;
  const stockAlertCount = (lowStockProducts?.length || 0) + (outOfStockProducts?.length || 0);
  const amcAlertsCount = amcRoutineDueCount + amcRenewalDueCount + amcMissedVisitsCount;

  const allNavItems: {
    id: NavigationSection;
    label: string;
    icon: React.ElementType;
    badgeCount?: number;
    badgeColor?: string;
    superAdminOnly?: boolean;
  }[] = [
    { id: 'Dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'Products', label: 'Products', icon: Package },
    { id: 'Inventory', label: 'Inventory Hub', icon: Boxes, badgeCount: stockAlertCount > 0 ? stockAlertCount : undefined, badgeColor: 'bg-amber-500' },
    { id: 'Suppliers', label: 'Suppliers', icon: Building2 },
    { id: 'Purchases', label: 'Purchase Bills', icon: ShoppingCart },
    { id: 'Services & Complaint', label: 'Services & Complaint', icon: Wrench, badgeCount: openComplaintsCount, badgeColor: 'bg-rose-500' },
    { id: 'AMC Subscriptions', label: 'AMC & Contracts', icon: ShieldCheck, badgeCount: amcAlertsCount > 0 ? amcAlertsCount : undefined, badgeColor: 'bg-indigo-600' },
    { id: 'Orders', label: 'Orders', icon: ShoppingBag, badgeCount: pendingOrdersCount, badgeColor: 'bg-blue-600' },
    { id: 'Customers', label: 'Customers', icon: Users },
    { id: 'Customer Ledger', label: 'Customer Ledger', icon: FileSpreadsheet },
    { id: 'Payments', label: 'Payments', icon: CreditCard },
    { id: 'Expenses', label: 'Expenses & P&L', icon: Receipt },
    { id: 'Technicians', label: 'Technicians', icon: UserCheck },
    { id: 'Notifications', label: 'WhatsApp & SMS', icon: BellRing },
    { id: 'Android App', label: 'Android App', icon: Smartphone },
    { id: 'Reports', label: 'Reports', icon: BarChart3 },
    { id: 'Staff', label: 'Staff & Roles', icon: UserCog, superAdminOnly: true },
    { id: 'Audit Logs', label: 'Audit Logs', icon: History },
    { id: 'Settings', label: 'Settings', icon: Settings }
  ];

  // Filter items based on staff permissions
  const navItems = allNavItems.filter((item) => {
    if (isSuperAdmin) return true;
    if (item.superAdminOnly) return false;

    const role = (adminProfile?.role || '').toUpperCase();
    if (!adminProfile?.customPermissions) {
      if (role === 'SALES') {
        return item.id === 'Dashboard' || item.id === 'Customers' || item.id === 'Orders';
      }
      if (role === 'MANAGER') {
        return item.id === 'Orders' || item.id === 'Technicians' || item.id === 'Products' || item.id === 'Inventory' || item.id === 'Reports';
      }
      if (role === 'AUDIT') {
        return item.id === 'Audit Logs' || item.id === 'Orders' || item.id === 'Payments';
      }
      if (role === 'FINANCE') {
        return item.id === 'Payments' || item.id === 'Customer Ledger' || item.id === 'Expenses';
      }
    }

    const mod = mapNavigationSectionToModule(item.id);
    if (!mod) return false;
    return hasPermission(mod, 'view');
  });

  return (
    <aside
      className={`fixed top-0 left-0 bottom-0 z-30 flex flex-col bg-slate-900 text-slate-300 border-r border-slate-800 transition-all duration-300 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center px-4 border-b border-slate-800/80 bg-slate-950/50 justify-between">
        {!collapsed ? (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-blue-600 to-blue-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-lg text-white tracking-tight">HOMOTOZ</span>
                <span className={`text-[10px] px-1.5 py-0.5 font-bold uppercase rounded border ${
                  isSuperAdmin 
                    ? 'bg-rose-500/20 text-rose-400 border-rose-500/30' 
                    : 'bg-blue-500/20 text-blue-400 border-blue-500/30'
                }`}>
                  {isSuperAdmin ? 'SUPER ADMIN' : (adminProfile?.role?.replace(/_/g, ' ') || 'STAFF')}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-normal truncate max-w-[140px]">
                Smart Security Portal
              </p>
            </div>
          </div>
        ) : (
          <div className="w-full flex justify-center">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-blue-600 to-blue-500 flex items-center justify-center text-white shadow-md">
              <Shield className="w-5 h-5" />
            </div>
          </div>
        )}
      </div>

      {/* Navigation List */}
      <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        <div className={`px-3 mb-2 text-[10px] font-semibold tracking-wider text-slate-400 uppercase ${collapsed ? 'hidden' : 'block'}`}>
          Operational Menu
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveSection(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors group relative cursor-pointer ${
                isActive
                  ? item.id === 'Staff' 
                    ? 'bg-rose-600 text-white shadow-sm shadow-rose-600/30 font-semibold'
                    : item.id === 'Audit Logs'
                    ? 'bg-teal-600 text-white shadow-sm shadow-teal-600/30 font-semibold'
                    : 'bg-blue-600 text-white shadow-sm shadow-blue-600/30 font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              } ${collapsed ? 'justify-center' : 'justify-between'}`}
              title={collapsed ? item.label : undefined}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-5 h-5 shrink-0 ${
                    isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                />
                {!collapsed && (
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="truncate">{item.label}</span>
                    {item.superAdminOnly && (
                      <Crown className="w-3 h-3 text-amber-400 shrink-0" />
                    )}
                  </div>
                )}
              </div>

              {!collapsed && item.badgeCount !== undefined && item.badgeCount > 0 && (
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full text-white font-bold leading-none ${
                    isActive ? 'bg-blue-800 text-white' : item.badgeColor || 'bg-slate-700'
                  }`}
                >
                  {item.badgeCount}
                </span>
              )}

              {/* Active Indicator bar */}
              {isActive && collapsed && (
                <span className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-blue-400 rounded-l" />
              )}
            </button>
          );
        })}
      </div>

      {/* Bottom Profile / Quick Info Card */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/40">
        {!collapsed ? (
          <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs border ${
                isSuperAdmin 
                  ? 'bg-rose-600/30 text-rose-300 border-rose-500/30' 
                  : 'bg-blue-700/60 text-blue-200 border-blue-500/30'
              }`}>
                {currentUser?.displayName?.charAt(0) || 'AD'}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate flex items-center gap-1">
                  {currentUser?.displayName || 'Admin'}
                  {isSuperAdmin && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
                </p>
                <p className="text-[10px] text-slate-400 truncate">
                  {adminProfile?.role || currentUser?.role || 'Staff'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex justify-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs border ${
              isSuperAdmin 
                ? 'bg-rose-600/30 text-rose-300 border-rose-500/30' 
                : 'bg-blue-700/60 text-blue-200 border-blue-500/30'
            }`} title="Admin Online">
              {currentUser?.displayName?.charAt(0) || 'AD'}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
