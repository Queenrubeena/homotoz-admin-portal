import React from 'react';
import { Calendar, Download, Printer, Filter } from 'lucide-react';
import { ReportDateFilter } from '../../utils/reportUtils';

interface ReportDateFilterBarProps {
  filter: ReportDateFilter;
  onFilterChange: (f: ReportDateFilter) => void;
  startDate: string;
  onStartDateChange: (d: string) => void;
  endDate: string;
  onEndDateChange: (d: string) => void;
  onExportCSV?: () => void;
  onPrint?: () => void;
  exportTitle?: string;
  subtitle?: string;
  allowAllTime?: boolean;
}

export const ReportDateFilterBar: React.FC<ReportDateFilterBarProps> = ({
  filter,
  onFilterChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  onExportCSV,
  onPrint,
  exportTitle = 'Export Report',
  subtitle,
  allowAllTime = true
}) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-3 print:hidden">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1 mr-1">
            <Filter className="w-3.5 h-3.5 text-blue-600" />
            Time Horizon:
          </span>

          <button
            type="button"
            id="filter-btn-today"
            onClick={() => onFilterChange('today')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              filter === 'today'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Today
          </button>

          <button
            type="button"
            id="filter-btn-this-week"
            onClick={() => onFilterChange('this_week')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              filter === 'this_week'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            This Week
          </button>

          <button
            type="button"
            id="filter-btn-this-month"
            onClick={() => onFilterChange('this_month')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              filter === 'this_month'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            This Month
          </button>

          <button
            type="button"
            id="filter-btn-custom"
            onClick={() => onFilterChange('custom')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
              filter === 'custom'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Custom Date Range
          </button>

          {allowAllTime && (
            <button
              type="button"
              id="filter-btn-all-time"
              onClick={() => onFilterChange('all_time')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                filter === 'all_time'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Time
            </button>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          {onExportCSV && (
            <button
              type="button"
              id="report-export-csv-btn"
              onClick={onExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-lg text-xs font-semibold transition-colors shadow-xs"
              title="Download CSV spreadsheet"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          )}

          {onPrint && (
            <button
              type="button"
              id="report-print-btn"
              onClick={onPrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300 rounded-lg text-xs font-semibold transition-colors shadow-xs"
              title="Print / Save as PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
          )}
        </div>
      </div>

      {/* Custom Date Inputs if 'custom' is active */}
      {filter === 'custom' && (
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-3 bg-blue-50/50 p-3 rounded-lg">
          <div className="flex items-center gap-2">
            <label htmlFor="custom-start-date" className="text-xs font-semibold text-slate-600">
              Start Date:
            </label>
            <input
              id="custom-start-date"
              type="date"
              value={startDate}
              onChange={(e) => onStartDateChange(e.target.value)}
              className="px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium text-slate-800"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="custom-end-date" className="text-xs font-semibold text-slate-600">
              End Date:
            </label>
            <input
              id="custom-end-date"
              type="date"
              value={endDate}
              onChange={(e) => onEndDateChange(e.target.value)}
              className="px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium text-slate-800"
            />
          </div>

          {startDate && endDate && (
            <span className="text-[11px] text-blue-700 font-medium">
              Filtering records between {startDate} and {endDate}
            </span>
          )}
        </div>
      )}

      {subtitle && (
        <p className="text-[11px] text-slate-400 italic">
          {subtitle}
        </p>
      )}
    </div>
  );
};
