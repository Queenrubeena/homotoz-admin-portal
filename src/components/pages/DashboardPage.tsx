import React, { useMemo } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { Badge } from '../common/Badge';
import { formatAnyDate } from '../../utils/dateUtils';
import { formatINR } from '../../utils/reportUtils';
import {
  TrendingUp,
  Receipt,
  FileSpreadsheet,
  Users,
  Building2,
  Package,
  ShoppingBag,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Wrench,
  ShieldCheck,
  Activity,
  Boxes,
  Plus,
  ArrowRight,
  Eye,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign
} from 'lucide-react';

interface DashboardPageProps {
  onOpenCreateOrder?: () => void;
  onOpenAddProduct?: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onOpenCreateOrder = () => {},
  onOpenAddProduct = () => {}
}) => {
  const {
    orders,
    customers,
    serviceComplaints,
    payments,
    expenses,
    products,
    suppliers,
    purchases,
    lowStockProducts,
    outOfStockProducts,
    getAllCustomerLedgers,
    getSupplierPayables,
    setActiveSection,
    setSelectedOrderIdForDetail
  } = useAdminData();

  // 1. Calculate the 8 Core Executive KPIs from Live Firestore Data
  const kpis = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // Orders Today & This Month
    let ordersTodayCount = 0;
    let ordersThisMonthCount = 0;
    let totalGrossRevenue = 0;

    orders.forEach((o) => {
      const amt = Number(o.totalAmount ?? o.finalAmount ?? 0);
      if (o.status !== 'Cancelled') {
        totalGrossRevenue += amt;
      }

      const orderDateStr = o.bookingDate || (o as any).orderDate || (o as any).createdAt || '';
      if (orderDateStr) {
        if (orderDateStr.startsWith(todayStr)) {
          ordersTodayCount++;
        }
        const parsed = new Date(orderDateStr);
        if (!isNaN(parsed.getTime()) && parsed.getMonth() === currentMonth && parsed.getFullYear() === currentYear) {
          ordersThisMonthCount++;
        }
      }
    });

    // Realized Collections
    const realizedCollections = payments
      .filter((p) => !p.isVoided && p.status !== 'Voided')
      .reduce((acc, p) => acc + Number(p.amountPaid ?? p.amount ?? 0), 0);

    // Total Expenses = All direct material purchases & operational overheads
    let directMaterialExpenses = 0;
    let operationalExpenses = 0;

    expenses.forEach((e) => {
      const amt = Number(e.amount || 0);
      if (e.category === 'Material Purchase') {
        directMaterialExpenses += amt;
      } else {
        operationalExpenses += amt;
      }
    });

    const purchasesTotal = purchases
      .filter((p) => p.status !== 'Cancelled')
      .reduce((sum, p) => sum + Number(p.grandTotal || p.amountPaid || 0), 0);

    // COGS = max of logged material expense or purchase orders
    const cogs = Math.max(directMaterialExpenses, purchasesTotal);
    const totalExpenses = cogs + operationalExpenses;

    // Net Profit = Total Gross Inflows - Total Expenses
    const netProfit = totalGrossRevenue - totalExpenses;
    const netProfitMargin = totalGrossRevenue > 0 ? (netProfit / totalGrossRevenue) * 100 : 0;

    // Outstanding Customer Dues (Accounts Receivable)
    const customerLedgers = getAllCustomerLedgers();
    const outstandingCustomerDues = customerLedgers.reduce(
      (sum, l) => sum + Math.max(0, Number(l.outstandingBalance || 0)),
      0
    );

    // Supplier Payables (Accounts Payable)
    const supplierPayablesList = getSupplierPayables();
    const supplierPayables = supplierPayablesList.reduce(
      (sum, p) => sum + Math.max(0, Number(p.dueAmount || 0)),
      0
    );

    // Inventory Valuation at Cost
    let inventoryCostValue = 0;
    let inventoryRetailValue = 0;
    let totalStockUnits = 0;

    products.forEach((p) => {
      const stock = Math.max(0, Number(p.stock ?? 0));
      const sellingPrice = Number(p.price || 0);
      const unitCost = Number(p.purchasePrice || p.costPrice || (sellingPrice > 0 ? Math.round(sellingPrice * 0.7) : 0));

      totalStockUnits += stock;
      inventoryCostValue += stock * unitCost;
      inventoryRetailValue += stock * sellingPrice;
    });

    // Low stock items count
    const totalLowStockItems = lowStockProducts.length + outOfStockProducts.length;

    return {
      totalGrossRevenue,
      realizedCollections,
      totalExpenses,
      netProfit,
      netProfitMargin,
      outstandingCustomerDues,
      supplierPayables,
      inventoryCostValue,
      inventoryRetailValue,
      totalStockUnits,
      ordersTodayCount,
      ordersThisMonthCount,
      totalLowStockItems,
      customerCountWithDues: customerLedgers.filter((l) => Number(l.outstandingBalance || 0) > 0).length,
      supplierCountWithDues: supplierPayablesList.filter((p) => Number(p.dueAmount || 0) > 0).length
    };
  }, [orders, payments, expenses, purchases, products, lowStockProducts, outOfStockProducts, getAllCustomerLedgers, getSupplierPayables]);

  // Order status distribution
  const statusCounts = {
    Pending: orders.filter((o) => o.status === 'Pending').length,
    Confirmed: orders.filter((o) => o.status === 'Confirmed').length,
    'Tech Assigned': orders.filter((o) => o.status === 'Technician Assigned').length,
    'In Progress': orders.filter((o) => o.status === 'In Progress').length,
    Completed: orders.filter((o) => o.status === 'Completed').length,
    Cancelled: orders.filter((o) => o.status === 'Cancelled').length
  };

  const handleViewOrder = (orderId: string) => {
    setSelectedOrderIdForDetail(orderId);
    setActiveSection('Orders');
  };

  const recentOrders = orders.slice(0, 5);
  const recentComplaints = serviceComplaints.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-blue-900 rounded-2xl p-6 text-white shadow-sm border border-blue-900/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 text-[11px] font-bold bg-blue-500/30 text-blue-200 border border-blue-400/30 rounded-full tracking-wide">
              EXECUTIVE PORTAL
            </span>
            <span className="text-xs text-slate-300">Live Business Analytics</span>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">HOMOTOZ Executive Dashboard</h1>
          <p className="text-xs text-blue-100/90 mt-1 max-w-2xl leading-relaxed">
            Real-time profitability tracking, customer receivables, supplier liabilities, stock asset valuation, and field dispatch execution.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCreateOrder}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Order Booking
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('Reports')}
            className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-lg border border-white/20 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            All Reports
          </button>
        </div>
      </div>

      {/* 8 Core Executive Dashboard KPIs (2 rows of 4 cards on desktop) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Executive Financial & Operational KPIs
          </h2>
          <span className="text-[11px] text-slate-400">Aggregated live from Firestore</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* 1. Total Revenue */}
          <div
            onClick={() => setActiveSection('Reports')}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-blue-300 hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600 group-hover:text-blue-600 transition-colors">
                Total Revenue
              </span>
              <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
                <TrendingUp className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-black text-slate-900 mt-2">
              {formatINR(kpis.totalGrossRevenue)}
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
              <span>Settled: {formatINR(kpis.realizedCollections)}</span>
              <span className="text-blue-600 font-semibold flex items-center gap-0.5">
                Sales Report &rarr;
              </span>
            </div>
          </div>

          {/* 2. Total Expenses */}
          <div
            onClick={() => setActiveSection('Expenses')}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-rose-300 hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600 group-hover:text-rose-600 transition-colors">
                Total Expenses
              </span>
              <span className="p-1.5 bg-rose-50 text-rose-600 rounded-lg">
                <Receipt className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-black text-rose-700 mt-2">
              {formatINR(kpis.totalExpenses)}
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
              <span>COGS & Overheads</span>
              <span className="text-rose-600 font-semibold flex items-center gap-0.5">
                Expense Ledger &rarr;
              </span>
            </div>
          </div>

          {/* 3. Net Profit */}
          <div
            onClick={() => setActiveSection('Reports')}
            className={`p-4 rounded-xl border shadow-xs hover:shadow-md transition-all cursor-pointer group ${
              kpis.netProfit >= 0
                ? 'bg-emerald-50/70 border-emerald-200'
                : 'bg-rose-50/70 border-rose-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Net Operating Profit
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5 ${
                  kpis.netProfit >= 0
                    ? 'bg-emerald-200 text-emerald-800'
                    : 'bg-rose-200 text-rose-800'
                }`}
              >
                {kpis.netProfit >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {kpis.netProfitMargin.toFixed(1)}% Margin
              </span>
            </div>
            <div
              className={`text-2xl font-black mt-2 ${
                kpis.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {kpis.netProfit < 0 ? '-' : ''}{formatINR(Math.abs(kpis.netProfit))}
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-600 mt-1">
              <span>Revenue minus Expenses</span>
              <span className="font-semibold text-blue-700">P&L Audit &rarr;</span>
            </div>
          </div>

          {/* 4. Outstanding Customer Dues */}
          <div
            onClick={() => setActiveSection('Reports')}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-amber-300 hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600 group-hover:text-amber-600 transition-colors">
                Outstanding Customer Dues
              </span>
              <span className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
                <Users className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-black text-amber-700 mt-2">
              {formatINR(kpis.outstandingCustomerDues)}
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
              <span>{kpis.customerCountWithDues} accounts with dues</span>
              <span className="text-amber-700 font-semibold flex items-center gap-0.5">
                Receivables &rarr;
              </span>
            </div>
          </div>

          {/* 5. Supplier Payables */}
          <div
            onClick={() => setActiveSection('Purchases')}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-rose-300 hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600 group-hover:text-rose-600 transition-colors">
                Supplier Payables
              </span>
              <span className="p-1.5 bg-rose-50 text-rose-600 rounded-lg">
                <Building2 className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-black text-rose-700 mt-2">
              {formatINR(kpis.supplierPayables)}
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
              <span>{kpis.supplierCountWithDues} vendor liabilities</span>
              <span className="text-rose-600 font-semibold flex items-center gap-0.5">
                Vendor Payables &rarr;
              </span>
            </div>
          </div>

          {/* 6. Inventory Value */}
          <div
            onClick={() => setActiveSection('Inventory')}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-blue-300 hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600 group-hover:text-blue-600 transition-colors">
                Inventory Value (At Cost)
              </span>
              <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
                <Package className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-black text-blue-700 mt-2">
              {formatINR(kpis.inventoryCostValue)}
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
              <span>{kpis.totalStockUnits} units on-hand</span>
              <span className="text-blue-600 font-semibold flex items-center gap-0.5">
                Stock Valuation &rarr;
              </span>
            </div>
          </div>

          {/* 7. Orders Today / This Month */}
          <div
            onClick={() => setActiveSection('Orders')}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600 group-hover:text-indigo-600 transition-colors">
                Orders Today / Month
              </span>
              <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                <ShoppingBag className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-black text-indigo-700 mt-2 flex items-baseline gap-1.5">
              <span>{kpis.ordersTodayCount} Today</span>
              <span className="text-xs font-normal text-slate-500">/ {kpis.ordersThisMonthCount} Month</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
              <span>Total: {orders.length} bookings</span>
              <span className="text-indigo-600 font-semibold flex items-center gap-0.5">
                Orders List &rarr;
              </span>
            </div>
          </div>

          {/* 8. Low Stock Items */}
          <div
            onClick={() => setActiveSection('Inventory')}
            className={`p-4 rounded-xl border shadow-xs hover:shadow-md transition-all cursor-pointer group ${
              kpis.totalLowStockItems > 0
                ? 'bg-amber-50/80 border-amber-200'
                : 'bg-emerald-50/80 border-emerald-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                Low Stock Items
              </span>
              <span
                className={`p-1.5 rounded-lg ${
                  kpis.totalLowStockItems > 0 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                <AlertTriangle className="w-4 h-4" />
              </span>
            </div>
            <div className="text-2xl font-black text-slate-900 mt-2">
              {kpis.totalLowStockItems} Models
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-600 mt-1">
              <span>{outOfStockProducts.length} Out • {lowStockProducts.length} Low</span>
              <span className="font-semibold text-amber-800">Restock &rarr;</span>
            </div>
          </div>
        </div>
      </div>

      {/* Order Status Pipeline Section */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600" />
              Order Status Summary Pipeline
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Live breakdown across fulfillment lifecycle & outstanding balance tracking
            </p>
          </div>
          <div className="text-xs font-medium text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
            Total Orders: <span className="font-bold text-slate-900">{orders.length}</span> • Receivables Due:{' '}
            <span className="font-bold text-amber-700">{formatINR(kpis.outstandingCustomerDues)}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {Object.entries(statusCounts).map(([statusName, count]) => (
            <div
              key={statusName}
              onClick={() => setActiveSection('Orders')}
              className="p-3 bg-slate-50 rounded-lg border border-slate-200/80 hover:border-blue-300 transition-colors cursor-pointer flex flex-col justify-between"
            >
              <span className="text-[11px] font-medium text-slate-500 truncate">{statusName}</span>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-lg font-bold text-slate-900">{count}</span>
                <Badge status={statusName} size="sm" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tables Section: Recent Orders & Recent Service Complaints */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Orders (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Customer Orders</h3>
              <p className="text-xs text-slate-500">Latest product & automation bookings</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('Orders')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
            >
              View All Orders &rarr;
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-semibold border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Product / Service</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400 text-xs">
                      No orders found in Firestore. Click "New Order Booking" above to create an order.
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3 font-semibold text-blue-600 whitespace-nowrap">
                        {order.id}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900 truncate max-w-[120px]">{order.customerName}</div>
                        <div className="text-[10px] text-slate-400">{order.customerPhone}</div>
                      </td>
                      <td className="px-4 py-3 max-w-[150px]">
                        <div className="truncate font-medium text-slate-800" title={order.itemSummary}>
                          {order.itemSummary}
                        </div>
                        <span className="text-[10px] text-slate-400 font-normal">{order.category}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-bold text-slate-900">{formatINR(order.totalAmount ?? order.finalAmount ?? 0)}</div>
                        {Number(order.balanceAmount || 0) > 0 && (
                          <div className="text-[10px] text-amber-600 font-medium">
                            Bal: {formatINR(order.balanceAmount || 0)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge status={order.paymentStatus} size="sm" />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge status={order.status} size="sm" />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleViewOrder(order.id)}
                          className="p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors cursor-pointer"
                          title="View Order Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Service & Complaint Requests (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Service & Complaint Requests</h3>
              <p className="text-xs text-slate-500">Check-up & diagnostic tickets</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('Services & Complaint')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
            >
              Manage &rarr;
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {recentComplaints.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No active service or complaint tickets found in Firestore.
              </div>
            ) : (
              recentComplaints.map((complaint) => (
                <div key={complaint.id} className="p-4 hover:bg-slate-50/80 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900">{complaint.id}</span>
                        <span className="text-[11px] px-1.5 py-0.2 bg-slate-100 text-slate-700 rounded font-medium border border-slate-200">
                          {complaint.category}
                        </span>
                        <Badge status={complaint.urgency} size="sm" />
                      </div>
                      <h4 className="text-xs font-semibold text-slate-800 mt-1">{complaint.serviceName}</h4>
                      <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{complaint.issueDescription}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-bold text-slate-900">{formatINR(complaint.amount)}</span>
                      <div className="mt-1">
                        <Badge status={complaint.status} size="sm" />
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Customer: <strong className="text-slate-700">{complaint.customerName}</strong></span>
                    <span>{formatAnyDate(complaint.date)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
