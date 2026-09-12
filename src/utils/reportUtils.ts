import { parseAnyDate } from './dateUtils';

export type ReportDateFilter = 'today' | 'this_week' | 'this_month' | 'custom' | 'all_time';

export interface DateFilterState {
  filter: ReportDateFilter;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}

/**
 * Checks whether a given date value (string, Date, Firestore timestamp)
 * falls within the specified date filter range.
 */
export function isDateWithinFilter(
  dateVal: any,
  filter: ReportDateFilter,
  customStartDate?: string,
  customEndDate?: string
): boolean {
  if (filter === 'all_time') return true;
  if (!dateVal) return false;

  const d = parseAnyDate(dateVal);
  if (!d) return false;

  const now = new Date();
  
  if (filter === 'today') {
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  }

  if (filter === 'this_week') {
    // Current week starting Monday 00:00:00 to Sunday 23:59:59
    const curr = new Date(now);
    const day = curr.getDay(); // 0 is Sunday, 1 is Monday...
    const diffToMonday = (day === 0 ? -6 : 1) - day;
    
    const startOfWeek = new Date(curr);
    startOfWeek.setDate(curr.getDate() + diffToMonday);
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    return d.getTime() >= startOfWeek.getTime() && d.getTime() <= endOfWeek.getTime();
  }

  if (filter === 'this_month') {
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }

  if (filter === 'custom') {
    if (customStartDate) {
      const start = new Date(`${customStartDate}T00:00:00`);
      if (!isNaN(start.getTime()) && d.getTime() < start.getTime()) return false;
    }
    if (customEndDate) {
      const end = new Date(`${customEndDate}T23:59:59.999`);
      if (!isNaN(end.getTime()) && d.getTime() > end.getTime()) return false;
    }
    return true;
  }

  return true;
}

/**
 * Returns a human-friendly label for the active date range filter.
 */
export function getDateFilterLabel(filter: ReportDateFilter, start?: string, end?: string): string {
  switch (filter) {
    case 'today':
      return 'Today (' + new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) + ')';
    case 'this_week':
      return 'This Week';
    case 'this_month':
      return 'This Month (' + new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) + ')';
    case 'custom':
      if (start && end) return `${start} to ${end}`;
      if (start) return `From ${start}`;
      if (end) return `Up to ${end}`;
      return 'Custom Range';
    case 'all_time':
    default:
      return 'All Recorded History';
  }
}

/**
 * Formats a number to Indian Rupee notation (e.g., ₹1,24,500).
 */
export function formatINR(val: number | null | undefined): string {
  const num = Number(val || 0);
  return '₹' + num.toLocaleString('en-IN');
}

/**
 * Formats a number to compact Indian Rupee notation (e.g., ₹1.25L or ₹45K).
 */
export function formatCompactINR(val: number | null | undefined): string {
  const num = Number(val || 0);
  if (Math.abs(num) >= 10000000) {
    return `₹${(num / 10000000).toFixed(2)} Cr`;
  }
  if (Math.abs(num) >= 100000) {
    return `₹${(num / 100000).toFixed(2)} L`;
  }
  if (Math.abs(num) >= 1000) {
    return `₹${(num / 1000).toFixed(1)} K`;
  }
  return `₹${num.toLocaleString('en-IN')}`;
}

/**
 * Exports data to a downloadable CSV file.
 */
export function exportToCSV(filename: string, headers: string[], rows: (string | number)[][]): void {
  const csvRows: string[] = [];

  // Header row
  csvRows.push(headers.map(h => `"${String(h).replace(/"/g, '""')}"`).join(','));

  // Data rows
  for (const row of rows) {
    csvRows.push(
      row
        .map(cell => {
          if (cell === null || cell === undefined) return '""';
          if (typeof cell === 'number') return String(cell);
          return `"${String(cell).replace(/"/g, '""')}"`;
        })
        .join(',')
    );
  }

  const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + csvRows.join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Prints the target section or opens system print preview for PDF saving.
 */
export function printReportSection(title: string): void {
  window.print();
}
