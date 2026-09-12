import React, { useState } from 'react';
import {
  TrendingUp,
  Receipt,
  FileSpreadsheet,
  Users,
  Building2,
  Package,
  Layers,
  UserCheck,
  ShieldCheck,
  BarChart3
} from 'lucide-react';
import { SalesReport } from '../reports/SalesReport';
import { ExpenseReport } from '../reports/ExpenseReport';
import { ProfitLossReport } from '../reports/ProfitLossReport';
import { CustomerOutstandingReport } from '../reports/CustomerOutstandingReport';
import { SupplierPayablesReport } from '../reports/SupplierPayablesReport';
import { InventoryValuationReport } from '../reports/InventoryValuationReport';
import { CategoryRevenueReport } from '../reports/CategoryRevenueReport';
import { TechnicianPerformanceReport } from '../reports/TechnicianPerformanceReport';
import { GstSummaryReport } from '../reports/GstSummaryReport';

export type ReportTabKey =
  | 'sales'
  | 'expenses'
  | 'pnl'
  | 'customer_outstanding'
  | 'supplier_payables'
  | 'inventory_valuation'
  | 'category_revenue'
  | 'technician'
  | 'gst_summary';

interface ReportTabConfig {
  id: ReportTabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

const REPORT_TABS: ReportTabConfig[] = [
  {
    id: 'sales',
    label: 'Sales Report',
    icon: TrendingUp,
    description: 'Booking volume, order turnover, cash advances and outstanding balances'
  },
  {
    id: 'expenses',
    label: 'Expense Report',
    icon: Receipt,
    description: 'Operational overheads, material purchases, and categorized cash outflows'
  },
  {
    id: 'pnl',
    label: 'Profit & Loss',
    icon: FileSpreadsheet,
    description: 'Executive income statement, COGS, gross margin and net operating profit'
  },
  {
    id: 'customer_outstanding',
    label: 'Customer Outstanding',
    icon: Users,
    description: 'Accounts receivable aging, pending order dues, and customer statements'
  },
  {
    id: 'supplier_payables',
    label: 'Supplier Payables',
    icon: Building2,
    description: 'Accounts payable liabilities, vendor invoices, and settlement tracking'
  },
  {
    id: 'inventory_valuation',
    label: 'Inventory Valuation',
    icon: Package,
    description: 'Stock valuation at procurement cost vs retail selling price & margin'
  },
  {
    id: 'category_revenue',
    label: 'Category-wise Revenue',
    icon: Layers,
    description: 'Product line contribution, ticket size and category volume spread'
  },
  {
    id: 'technician',
    label: 'Technician Performance',
    icon: UserCheck,
    description: 'Field engineer scorecard, customer ratings, and job completion metrics'
  },
  {
    id: 'gst_summary',
    label: 'GST Summary',
    icon: ShieldCheck,
    description: 'Output tax collected, input tax credit (ITC) and net tax liability'
  }
];

export const ReportsPage: React.FC = () => {
  const [activeReportTab, setActiveReportTab] = useState<ReportTabKey>('sales');

  const currentTabConfig = REPORT_TABS.find((t) => t.id === activeReportTab) || REPORT_TABS[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-blue-100 text-blue-700 rounded-lg">
              <BarChart3 className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-slate-900">Executive Business Reports</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time financial audits, operational KPIs, receivables, liabilities, and statutory compliance.
          </p>
        </div>
      </div>

      {/* Report Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin border-b border-slate-200 print:hidden">
        {REPORT_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeReportTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-btn-${tab.id}`}
              type="button"
              onClick={() => setActiveReportTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content Display */}
      <div className="transition-opacity duration-200">
        {activeReportTab === 'sales' && <SalesReport />}
        {activeReportTab === 'expenses' && <ExpenseReport />}
        {activeReportTab === 'pnl' && <ProfitLossReport />}
        {activeReportTab === 'customer_outstanding' && <CustomerOutstandingReport />}
        {activeReportTab === 'supplier_payables' && <SupplierPayablesReport />}
        {activeReportTab === 'inventory_valuation' && <InventoryValuationReport />}
        {activeReportTab === 'category_revenue' && <CategoryRevenueReport />}
        {activeReportTab === 'technician' && <TechnicianPerformanceReport />}
        {activeReportTab === 'gst_summary' && <GstSummaryReport />}
      </div>
    </div>
  );
};
