import React, { useMemo, useState } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { ReportDateFilterBar } from './ReportDateFilterBar';
import {
  isDateWithinFilter,
  formatINR,
  exportToCSV,
  printReportSection,
  ReportDateFilter,
  getDateFilterLabel
} from '../../utils/reportUtils';
import { TrendingUp, TrendingDown, DollarSign, PieChart, ShieldCheck, ArrowUpRight, ArrowDownRight } from 'lucide-react';

export const ProfitLossReport: React.FC = () => {
  const { orders, expenses, purchases, payments } = useAdminData();
  const [dateFilter, setDateFilter] = useState<ReportDateFilter>('this_month');
  const [startDate, setStartDate] = useState<string>(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split('T')[0]);

  // Compute P&L data dynamically based on selected date filter
  const pnlData = useMemo(() => {
    // 1. Revenue calculations from Orders in date range
    const ordersInRange = orders.filter((o) => {
      const orderDate = o.bookingDate || (o as any).orderDate || (o as any).createdAt || '';
      return isDateWithinFilter(orderDate, dateFilter, startDate, endDate) && o.status !== 'Cancelled';
    });

    let productRevenue = 0;
    let serviceRevenue = 0;
    let totalGrossRevenue = 0;

    ordersInRange.forEach((o) => {
      const total = Number(o.totalAmount || o.finalAmount || 0);
      totalGrossRevenue += total;

      // Classify line items if present
      if (o.items && o.items.length > 0) {
        o.items.forEach((item) => {
          const itemTotal = Number(item.totalPrice || item.unitPrice * item.quantity || 0);
          if (item.type === 'Service') {
            serviceRevenue += itemTotal;
          } else {
            productRevenue += itemTotal;
          }
        });
      } else {
        // Fallback based on category
        if (o.category === 'CCTV' || o.category === 'Door Lock') {
          productRevenue += total * 0.75;
          serviceRevenue += total * 0.25;
        } else {
          productRevenue += total * 0.6;
          serviceRevenue += total * 0.4;
        }
      }
    });

    // 2. Direct Materials / COGS
    const expensesInRange = expenses.filter((e) => {
      const expDate = e.date || (e as any).createdAt || '';
      return isDateWithinFilter(expDate, dateFilter, startDate, endDate);
    });

    const purchasesInRange = purchases.filter((p) => {
      const pDate = p.purchaseDate || (p as any).createdAt || '';
      return isDateWithinFilter(pDate, dateFilter, startDate, endDate) && p.status !== 'Cancelled';
    });

    // COGS = Material purchases logged in expenses OR purchases received
    let directMaterialExpenses = 0;
    let travelExpenses = 0;
    let salaryExpenses = 0;
    let officeExpenses = 0;
    let marketingExpenses = 0;
    let toolsExpenses = 0;
    let miscExpenses = 0;

    expensesInRange.forEach((e) => {
      const amt = Number(e.amount || 0);
      switch (e.category) {
        case 'Material Purchase':
          directMaterialExpenses += amt;
          break;
        case 'Technician Travel/Fuel':
          travelExpenses += amt;
          break;
        case 'Salary':
          salaryExpenses += amt;
          break;
        case 'Office Expense':
          officeExpenses += amt;
          break;
        case 'Marketing':
          marketingExpenses += amt;
          break;
        case 'Tools/Repair':
          toolsExpenses += amt;
          break;
        default:
          miscExpenses += amt;
          break;
      }
    });

    // Add purchases PO grand total to material costs if not already captured in material expenses
    const purchasesTotal = purchasesInRange.reduce((sum, p) => sum + Number(p.grandTotal || p.amountPaid || 0), 0);
    // Use the higher of recorded material expenses or verified PO procurements to prevent underreporting COGS
    const costOfGoodsSold = Math.max(directMaterialExpenses, purchasesTotal);

    const grossProfit = totalGrossRevenue - costOfGoodsSold;
    const grossMarginPercent = totalGrossRevenue > 0 ? (grossProfit / totalGrossRevenue) * 100 : 0;

    const operatingOverhead =
      travelExpenses +
      salaryExpenses +
      officeExpenses +
      marketingExpenses +
      toolsExpenses +
      miscExpenses;

    const totalExpenses = costOfGoodsSold + operatingOverhead;
    const netProfit = totalGrossRevenue - totalExpenses;
    const netMarginPercent = totalGrossRevenue > 0 ? (netProfit / totalGrossRevenue) * 100 : 0;

    return {
      productRevenue,
      serviceRevenue,
      totalGrossRevenue,
      costOfGoodsSold,
      grossProfit,
      grossMarginPercent,
      operatingOverhead,
      expenseBreakdown: {
        'Technician Travel & Fuel': travelExpenses,
        'Salaries & Workforce': salaryExpenses,
        'Office & Administrative': officeExpenses,
        'Marketing & Customer Acquisition': marketingExpenses,
        'Tools & Repair Maintenance': toolsExpenses,
        'Miscellaneous Expenses': miscExpenses
      },
      totalExpenses,
      netProfit,
      netMarginPercent,
      orderCount: ordersInRange.length,
      expenseCount: expensesInRange.length
    };
  }, [orders, expenses, purchases, dateFilter, startDate, endDate]);

  // Handle Export CSV
  const handleExportCSV = () => {
    const headers = ['Financial Line Item', 'Classification', 'Amount (INR)', 'Percentage of Revenue'];

    const rev = pnlData.totalGrossRevenue;
    const rows = [
      ['Hardware Product Sales', 'Revenue Inflow', pnlData.productRevenue, rev > 0 ? `${((pnlData.productRevenue / rev) * 100).toFixed(1)}%` : '0%'],
      ['Installation & Service Fee', 'Revenue Inflow', pnlData.serviceRevenue, rev > 0 ? `${((pnlData.serviceRevenue / rev) * 100).toFixed(1)}%` : '0%'],
      ['TOTAL GROSS REVENUE', 'Total Inflow', pnlData.totalGrossRevenue, '100%'],
      ['Cost of Goods Sold (COGS)', 'Direct Materials', pnlData.costOfGoodsSold, rev > 0 ? `${((pnlData.costOfGoodsSold / rev) * 100).toFixed(1)}%` : '0%'],
      ['GROSS OPERATING PROFIT', 'Gross Profit', pnlData.grossProfit, `${pnlData.grossMarginPercent.toFixed(1)}%`],
      ...(Object.entries(pnlData.expenseBreakdown) as [string, number][]).map(([key, val]) => [
        key,
        'Operating Expense',
        val,
        rev > 0 ? `${((val / rev) * 100).toFixed(1)}%` : '0%'
      ]),
      ['TOTAL OPERATING OVERHEAD', 'Total Overhead', pnlData.operatingOverhead, rev > 0 ? `${((pnlData.operatingOverhead / rev) * 100).toFixed(1)}%` : '0%'],
      ['NET OPERATING PROFIT (EBITDA)', 'Net Income', pnlData.netProfit, `${pnlData.netMarginPercent.toFixed(1)}%`]
    ];

    exportToCSV(`HOMOTOZ_Profit_Loss_${dateFilter}`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Date Filter Bar */}
      <ReportDateFilterBar
        filter={dateFilter}
        onFilterChange={setDateFilter}
        startDate={startDate}
        onStartDateChange={setStartDate}
        endDate={endDate}
        onEndDateChange={setEndDate}
        onExportCSV={handleExportCSV}
        onPrint={() => printReportSection('Profit & Loss Statement')}
        subtitle={`Income Statement & Profitability Audit: ${getDateFilterLabel(dateFilter, startDate, endDate)}`}
      />

      {/* Top Level Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Gross Operating Revenue</span>
            <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-2">
            {formatINR(pnlData.totalGrossRevenue)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {pnlData.orderCount} customer orders invoiced
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Cost of Goods (COGS)</span>
            <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-blue-700 mt-2">
            {formatINR(pnlData.costOfGoodsSold)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Hardware & direct stock costs
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Gross Profit</span>
            <span className="text-xs font-bold px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full">
              {pnlData.grossMarginPercent.toFixed(1)}% Margin
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {formatINR(pnlData.grossProfit)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Revenue minus Direct Material Costs
          </p>
        </div>

        <div
          className={`p-4 rounded-xl border shadow-xs ${
            pnlData.netProfit >= 0
              ? 'bg-emerald-50/70 border-emerald-200'
              : 'bg-rose-50/70 border-rose-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Net Operating Profit
            </span>
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                pnlData.netProfit >= 0
                  ? 'bg-emerald-200 text-emerald-800'
                  : 'bg-rose-200 text-rose-800'
              }`}
            >
              {pnlData.netProfit >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
              {pnlData.netMarginPercent.toFixed(1)}%
            </span>
          </div>
          <div
            className={`text-2xl font-bold mt-2 ${
              pnlData.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {pnlData.netProfit < 0 ? '-' : ''}{formatINR(Math.abs(pnlData.netProfit))}
          </div>
          <p className="text-[11px] text-slate-600 mt-1">
            After COGS + All Operating Overheads
          </p>
        </div>
      </div>

      {/* Formal Income Statement Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Executive Income Statement (P&L)</h3>
            <p className="text-xs text-slate-500">Comprehensive profit and expense audit structure</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 bg-blue-100 text-blue-800 rounded-md text-[11px] font-semibold">
              Accrual Basis
            </span>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* 1. Operating Revenue */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-900 uppercase tracking-wider bg-slate-100 px-3 py-1.5 rounded-md flex items-center justify-between">
              <span>1. Operating Revenue</span>
              <span>Amount (INR)</span>
            </div>
            <div className="space-y-1.5 px-3">
              <div className="flex items-center justify-between text-xs py-1">
                <span className="text-slate-600 pl-2">Hardware Product Sales Turnover</span>
                <span className="font-semibold text-slate-900">{formatINR(pnlData.productRevenue)}</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1">
                <span className="text-slate-600 pl-2">Installation & Service Labor Fee</span>
                <span className="font-semibold text-slate-900">{formatINR(pnlData.serviceRevenue)}</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5 font-bold border-t border-slate-200 text-emerald-700">
                <span>Total Gross Revenue (A)</span>
                <span>{formatINR(pnlData.totalGrossRevenue)}</span>
              </div>
            </div>
          </div>

          {/* 2. Direct Costs */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-900 uppercase tracking-wider bg-slate-100 px-3 py-1.5 rounded-md flex items-center justify-between">
              <span>2. Cost of Goods Sold (COGS)</span>
              <span>Amount (INR)</span>
            </div>
            <div className="space-y-1.5 px-3">
              <div className="flex items-center justify-between text-xs py-1">
                <span className="text-slate-600 pl-2">Hardware Purchases & Material Procurement</span>
                <span className="font-semibold text-slate-900">{formatINR(pnlData.costOfGoodsSold)}</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5 font-bold border-t border-slate-200 text-blue-700">
                <span>Gross Operating Profit [A - COGS]</span>
                <span>{formatINR(pnlData.grossProfit)} ({pnlData.grossMarginPercent.toFixed(1)}%)</span>
              </div>
            </div>
          </div>

          {/* 3. Operating Overheads */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-900 uppercase tracking-wider bg-slate-100 px-3 py-1.5 rounded-md flex items-center justify-between">
              <span>3. Operating Overheads & Operational Expenses</span>
              <span>Amount (INR)</span>
            </div>
            <div className="space-y-1.5 px-3">
              {(Object.entries(pnlData.expenseBreakdown) as [string, number][]).map(([category, amount]) => (
                <div key={category} className="flex items-center justify-between text-xs py-1">
                  <span className="text-slate-600 pl-2">{category}</span>
                  <span className="font-medium text-slate-800">{formatINR(amount)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between text-xs py-1.5 font-bold border-t border-slate-200 text-rose-700">
                <span>Total Operating Overhead (B)</span>
                <span>{formatINR(pnlData.operatingOverhead)}</span>
              </div>
            </div>
          </div>

          {/* 4. Final Net Profit */}
          <div className="p-4 bg-slate-900 text-white rounded-xl flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Net Operating Profit (EBITDA)
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Gross Profit minus Total Operating Overhead
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-black text-emerald-400">
                {formatINR(pnlData.netProfit)}
              </div>
              <div className="text-xs font-bold text-slate-300">
                {pnlData.netMarginPercent.toFixed(1)}% Net Margin
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
