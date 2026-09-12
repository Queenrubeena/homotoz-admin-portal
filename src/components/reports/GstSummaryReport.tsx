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
import { ShieldCheck, Receipt, Landmark, FileCheck, ArrowRight } from 'lucide-react';

export const GstSummaryReport: React.FC = () => {
  const { orders, purchases, expenses, settings } = useAdminData();
  const [dateFilter, setDateFilter] = useState<ReportDateFilter>('this_month');
  const [startDate, setStartDate] = useState<string>(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split('T')[0]);

  // Aggregate GST Metrics
  const gstMetrics = useMemo(() => {
    // 1. Output GST from Orders in date range
    const ordersInRange = orders.filter((o) => {
      const d = o.bookingDate || (o as any).orderDate || (o as any).createdAt || '';
      return isDateWithinFilter(d, dateFilter, startDate, endDate) && o.status !== 'Cancelled';
    });

    let totalTaxableTurnover = 0;
    let totalOutputGst = 0;
    let outputCgst = 0;
    let outputSgst = 0;

    // HSN / Category breakdown
    const hsnSummary: Record<
      string,
      {
        hsnSac: string;
        description: string;
        taxableAmount: number;
        cgst: number;
        sgst: number;
        totalGst: number;
        rate: number;
      }
    > = {
      'HSN-8525': {
        hsnSac: 'HSN 8525',
        description: 'CCTV Surveillance & Security Cameras',
        taxableAmount: 0,
        cgst: 0,
        sgst: 0,
        totalGst: 0,
        rate: 18
      },
      'HSN-8301': {
        hsnSac: 'HSN 8301',
        description: 'Smart Digital Door Locks & Access Hardware',
        taxableAmount: 0,
        cgst: 0,
        sgst: 0,
        totalGst: 0,
        rate: 18
      },
      'HSN-8479': {
        hsnSac: 'HSN 8479',
        description: 'Motorized Gate Automation Actuators',
        taxableAmount: 0,
        cgst: 0,
        sgst: 0,
        totalGst: 0,
        rate: 18
      },
      'SAC-9987': {
        hsnSac: 'SAC 9987',
        description: 'Maintenance, Repair & Installation Services',
        taxableAmount: 0,
        cgst: 0,
        sgst: 0,
        totalGst: 0,
        rate: 18
      },
      'OTHER': {
        hsnSac: 'OTHER',
        description: 'Smart Home Security & Miscellaneous Automation',
        taxableAmount: 0,
        cgst: 0,
        sgst: 0,
        totalGst: 0,
        rate: 18
      }
    };

    ordersInRange.forEach((o) => {
      const total = Number(o.totalAmount || o.finalAmount || 0);
      // Effective GST 18%: Gross = Taxable * 1.18 => Taxable = Gross / 1.18, GST = Gross - Taxable
      const gstRate = 18;
      const calculatedGst = o.gstAmount ?? Math.round(total - total / (1 + gstRate / 100));
      const taxable = Math.max(0, total - calculatedGst);

      totalTaxableTurnover += taxable;
      totalOutputGst += calculatedGst;
      outputCgst += calculatedGst / 2;
      outputSgst += calculatedGst / 2;

      let key = 'OTHER';
      if (o.category === 'CCTV') key = 'HSN-8525';
      else if (o.category === 'Door Lock') key = 'HSN-8301';
      else if (o.category === 'Motorized Gate') key = 'HSN-8479';
      else if (o.category === 'Home Automation') key = 'OTHER';

      if (hsnSummary[key]) {
        hsnSummary[key].taxableAmount += taxable;
        hsnSummary[key].cgst += calculatedGst / 2;
        hsnSummary[key].sgst += calculatedGst / 2;
        hsnSummary[key].totalGst += calculatedGst;
      }
    });

    // 2. Input Tax Credit (ITC) from Purchases
    const purchasesInRange = purchases.filter((p) => {
      const d = p.purchaseDate || (p as any).createdAt || '';
      return isDateWithinFilter(d, dateFilter, startDate, endDate) && p.status !== 'Cancelled';
    });

    let totalInputGst = 0;
    let inputCgst = 0;
    let inputSgst = 0;
    let totalPurchasesTaxable = 0;

    purchasesInRange.forEach((p) => {
      const gst = Number(p.totalGst || 0);
      const sub = Number(p.subTotal || p.grandTotal - gst || 0);
      totalInputGst += gst;
      inputCgst += gst / 2;
      inputSgst += gst / 2;
      totalPurchasesTaxable += sub;
    });

    // Also check if any material purchase expenses have GST included
    const expensesInRange = expenses.filter((e) => {
      const d = e.date || (e as any).createdAt || '';
      return isDateWithinFilter(d, dateFilter, startDate, endDate) && e.category === 'Material Purchase';
    });

    if (totalInputGst === 0 && expensesInRange.length > 0) {
      expensesInRange.forEach((e) => {
        const amt = Number(e.amount || 0);
        const estGst = Math.round(amt - amt / 1.18);
        totalInputGst += estGst;
        inputCgst += estGst / 2;
        inputSgst += estGst / 2;
      });
    }

    const netGstLiability = totalOutputGst - totalInputGst;

    return {
      totalTaxableTurnover,
      totalOutputGst,
      outputCgst,
      outputSgst,
      totalInputGst,
      inputCgst,
      inputSgst,
      netGstLiability,
      ordersCount: ordersInRange.length,
      purchasesCount: purchasesInRange.length,
      hsnSummary: Object.values(hsnSummary).filter((h) => h.taxableAmount > 0)
    };
  }, [orders, purchases, expenses, dateFilter, startDate, endDate]);

  const handleExportCSV = () => {
    const headers = [
      'HSN / SAC Code',
      'Tax Category Description',
      'Applicable GST Rate',
      'Taxable Turnover (INR)',
      'CGST (INR)',
      'SGST (INR)',
      'Total Output GST (INR)'
    ];

    const rows = gstMetrics.hsnSummary.map((h) => [
      h.hsnSac,
      h.description,
      `${h.rate}%`,
      h.taxableAmount,
      h.cgst,
      h.sgst,
      h.totalGst
    ]);

    // Add summary totals
    rows.push([
      'TOTAL OUTPUT TAX',
      'All Categories Sales',
      '18% Avg',
      gstMetrics.totalTaxableTurnover,
      gstMetrics.outputCgst,
      gstMetrics.outputSgst,
      gstMetrics.totalOutputGst
    ]);

    rows.push([
      'INPUT TAX CREDIT (ITC)',
      'Purchases & Materials Inward',
      '18% Avg',
      '—',
      gstMetrics.inputCgst,
      gstMetrics.inputSgst,
      gstMetrics.totalInputGst
    ]);

    rows.push([
      'NET GST PAYABLE',
      'Net Tax Balance to Govt',
      '—',
      '—',
      Math.max(0, gstMetrics.netGstLiability / 2),
      Math.max(0, gstMetrics.netGstLiability / 2),
      Math.max(0, gstMetrics.netGstLiability)
    ]);

    exportToCSV(`HOMOTOZ_GST_Tax_Report_${dateFilter}`, headers, rows);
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
        onPrint={() => printReportSection('GST Tax Audit Report')}
        subtitle={`Goods and Services Tax (GST) compliance audit for: ${getDateFilterLabel(dateFilter, startDate, endDate)}`}
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Output GST (Collected)</span>
            <span className="p-1.5 bg-rose-50 text-rose-600 rounded-lg">
              <Receipt className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-rose-700 mt-2">
            {formatINR(gstMetrics.totalOutputGst)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            CGST: {formatINR(gstMetrics.outputCgst)} • SGST: {formatINR(gstMetrics.outputSgst)}
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Input Tax Credit (ITC)</span>
            <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <FileCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-blue-700 mt-2">
            {formatINR(gstMetrics.totalInputGst)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Tax paid on verified vendor purchases & stock
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Taxable Turnover</span>
            <span className="p-1.5 bg-slate-100 text-slate-700 rounded-lg">
              <Landmark className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {formatINR(gstMetrics.totalTaxableTurnover)}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Base invoiced sales value before GST
          </p>
        </div>

        <div
          className={`p-4 rounded-xl border shadow-xs ${
            gstMetrics.netGstLiability > 0
              ? 'bg-amber-50/70 border-amber-200'
              : 'bg-emerald-50/70 border-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Net Tax Liability
            </span>
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                gstMetrics.netGstLiability > 0
                  ? 'bg-amber-200 text-amber-900'
                  : 'bg-emerald-200 text-emerald-900'
              }`}
            >
              {gstMetrics.netGstLiability > 0 ? 'Payable to Govt' : 'ITC Surplus'}
            </span>
          </div>
          <div
            className={`text-2xl font-bold mt-2 ${
              gstMetrics.netGstLiability > 0 ? 'text-amber-800' : 'text-emerald-700'
            }`}
          >
            {formatINR(Math.abs(gstMetrics.netGstLiability))}
          </div>
          <p className="text-[11px] text-slate-600 mt-1">
            Output GST minus Input Tax Credit
          </p>
        </div>
      </div>

      {/* Tax Computation & GSTIN Information */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Tax Reconciliation Summary (GSTR-3B Basis)</h3>
            <p className="text-xs text-slate-500">Official computation of outward and inward GST components</p>
          </div>
          {settings?.gstin && (
            <div className="text-right">
              <span className="text-xs text-slate-400 block font-medium">Filing Entity GSTIN</span>
              <span className="text-xs font-mono font-bold text-blue-700">{settings.gstin}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <div className="text-xs font-bold text-slate-700 uppercase">1. Outward Supplies (Output Tax)</div>
            <div className="text-xl font-bold text-slate-900">{formatINR(gstMetrics.totalOutputGst)}</div>
            <div className="text-xs text-slate-600 flex justify-between pt-1 border-t border-slate-200">
              <span>Central GST (9%):</span>
              <span className="font-semibold">{formatINR(gstMetrics.outputCgst)}</span>
            </div>
            <div className="text-xs text-slate-600 flex justify-between">
              <span>State GST (9%):</span>
              <span className="font-semibold">{formatINR(gstMetrics.outputSgst)}</span>
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <div className="text-xs font-bold text-slate-700 uppercase">2. Inward Supplies (Input Tax Credit)</div>
            <div className="text-xl font-bold text-blue-700">{formatINR(gstMetrics.totalInputGst)}</div>
            <div className="text-xs text-slate-600 flex justify-between pt-1 border-t border-slate-200">
              <span>ITC Central GST:</span>
              <span className="font-semibold">{formatINR(gstMetrics.inputCgst)}</span>
            </div>
            <div className="text-xs text-slate-600 flex justify-between">
              <span>ITC State GST:</span>
              <span className="font-semibold">{formatINR(gstMetrics.inputSgst)}</span>
            </div>
          </div>

          <div className="p-4 bg-slate-900 text-white rounded-xl space-y-2">
            <div className="text-xs font-bold text-slate-300 uppercase">3. Net Tax Payable (Outflow)</div>
            <div className="text-xl font-black text-emerald-400">
              {formatINR(Math.max(0, gstMetrics.netGstLiability))}
            </div>
            <div className="text-xs text-slate-300 flex justify-between pt-1 border-t border-slate-700">
              <span>Net CGST Payable:</span>
              <span className="font-semibold">{formatINR(Math.max(0, gstMetrics.netGstLiability / 2))}</span>
            </div>
            <div className="text-xs text-slate-300 flex justify-between">
              <span>Net SGST Payable:</span>
              <span className="font-semibold">{formatINR(Math.max(0, gstMetrics.netGstLiability / 2))}</span>
            </div>
          </div>
        </div>
      </div>

      {/* HSN & SAC Wise Turnover Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            HSN / SAC Code Summary
          </h3>
          <span className="text-xs text-slate-500">
            Statutory tax category breakdown
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">HSN / SAC</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3 text-center">Tax Rate</th>
                <th className="px-4 py-3 text-right">Taxable Turnover</th>
                <th className="px-4 py-3 text-right">CGST (9%)</th>
                <th className="px-4 py-3 text-right">SGST (9%)</th>
                <th className="px-4 py-3 text-right">Total Output Tax</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {gstMetrics.hsnSummary.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400 text-xs">
                    No taxable sales records found in this date period.
                  </td>
                </tr>
              ) : (
                gstMetrics.hsnSummary.map((h) => (
                  <tr key={h.hsnSac} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-blue-700">{h.hsnSac}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{h.description}</td>
                    <td className="px-4 py-3 text-center font-bold text-slate-700">{h.rate}%</td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      {formatINR(h.taxableAmount)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600 font-medium">
                      {formatINR(h.cgst)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600 font-medium">
                      {formatINR(h.sgst)}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-rose-700">
                      {formatINR(h.totalGst)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
