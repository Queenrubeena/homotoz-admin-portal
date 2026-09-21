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
import { Badge } from '../common/Badge';
import { Users, Star, CheckCircle, Clock, Award, Search } from 'lucide-react';

export const TechnicianPerformanceReport: React.FC = () => {
  const { technicians, orders, serviceComplaints } = useAdminData();
  const [dateFilter, setDateFilter] = useState<ReportDateFilter>('this_month');
  const [startDate, setStartDate] = useState<string>(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Compute stats per technician
  const techStats = useMemo(() => {
    // Filter orders in date range
    const ordersInRange = orders.filter((o) => {
      const d = o.bookingDate || (o as any).orderDate || (o as any).createdAt || '';
      return isDateWithinFilter(d, dateFilter, startDate, endDate);
    });

    const complaintsInRange = serviceComplaints.filter((c) => {
      const d = c.date || (c as any).createdAt || '';
      return isDateWithinFilter(d, dateFilter, startDate, endDate);
    });

    let totalCompletedInRange = 0;
    let totalAssignedInRange = 0;
    let totalRatingsSum = 0;

    const list = technicians.map((tech) => {
      // Matched orders for this tech
      const techOrders = ordersInRange.filter(
        (o) => o.technicianId === tech.id || o.technicianName === tech.name
      );

      const assignedCount = techOrders.length;
      const completedCount = techOrders.filter((o) => o.status === 'Completed').length;
      const inProgressCount = techOrders.filter(
        (o) => o.status === 'In Progress' || o.status === 'Technician Assigned'
      ).length;

      const techComplaints = complaintsInRange.filter(
        (c) => c.technicianId === tech.id || c.technicianName === tech.name
      );
      const complaintsResolved = techComplaints.filter(
        (c) => c.status === 'Resolved' || c.status === 'Closed'
      ).length;

      const revenueHandled = techOrders
        .filter((o) => o.status !== 'Cancelled')
        .reduce((sum, o) => sum + Number(o.totalAmount || o.finalAmount || 0), 0);

      const completionRate = assignedCount > 0 ? (completedCount / assignedCount) * 100 : (tech.completedJobsCount > 0 ? 100 : 0);

      totalCompletedInRange += completedCount;
      totalAssignedInRange += assignedCount;
      totalRatingsSum += Number(tech.rating || 5.0);

      return {
        tech,
        assignedCount,
        completedCount,
        inProgressCount,
        complaintsCount: techComplaints.length,
        complaintsResolved,
        revenueHandled,
        completionRate,
        lifetimeCompleted: tech.completedJobsCount || 0
      };
    });

    // Apply UI search and status filters
    const filteredList = list.filter(({ tech }) => {
      if (statusFilter !== 'ALL' && tech.currentStatus !== statusFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = (tech.name || '').toLowerCase().includes(q);
        const matchesPhone = (tech.phone || '').toLowerCase().includes(q);
        const matchesSpec = (tech.specialization || []).join(' ').toLowerCase().includes(q);
        if (!matchesName && !matchesPhone && !matchesSpec) return false;
      }
      return true;
    });

    const averageWorkforceRating = technicians.length > 0 ? (totalRatingsSum / technicians.length).toFixed(1) : '5.0';

    return {
      filteredList,
      totalTechnicians: technicians.length,
      activeTechnicians: technicians.filter((t) => t.isActive).length,
      totalCompletedInRange,
      totalAssignedInRange,
      averageWorkforceRating
    };
  }, [technicians, orders, serviceComplaints, dateFilter, startDate, endDate, searchQuery, statusFilter]);

  const handleExportCSV = () => {
    const headers = [
      'Technician ID',
      'Full Name',
      'Phone Number',
      'Specializations',
      'Current Status',
      'Customer Star Rating',
      'Assigned Jobs in Period',
      'Completed Jobs in Period',
      'Completion Rate (%)',
      'Revenue Handled (INR)',
      'Lifetime Completed Jobs'
    ];

    const rows = techStats.filteredList.map(({ tech, assignedCount, completedCount, completionRate, revenueHandled, lifetimeCompleted }) => [
      tech.id,
      tech.name,
      tech.phone,
      (tech.specialization || []).join('; '),
      tech.currentStatus,
      tech.rating || 5.0,
      assignedCount,
      completedCount,
      `${completionRate.toFixed(1)}%`,
      revenueHandled,
      lifetimeCompleted
    ]);

    exportToCSV(`HOMOTOZ_Technician_Performance_${dateFilter}`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Date Filter & Export Bar */}
      <ReportDateFilterBar
        filter={dateFilter}
        onFilterChange={setDateFilter}
        startDate={startDate}
        onStartDateChange={setStartDate}
        endDate={endDate}
        onEndDateChange={setEndDate}
        onExportCSV={handleExportCSV}
        onPrint={() => printReportSection('Technician Performance Report')}
        subtitle={`Field engineer workforce productivity scorecard: ${getDateFilterLabel(dateFilter, startDate, endDate)}`}
      />

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Active Field Workforce</span>
            <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {techStats.activeTechnicians} Engineers
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Out of {techStats.totalTechnicians} registered technicians
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Completed in Period</span>
            <span className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <CheckCircle className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-2">
            {techStats.totalCompletedInRange} Jobs
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {techStats.totalAssignedInRange} assignments dispatched
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Average Customer Rating</span>
            <span className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
              <Star className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-amber-600 mt-2 flex items-center gap-1">
            <span>★</span>
            <span>{techStats.averageWorkforceRating}</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            From verified post-service customer audits
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Fulfillment Efficiency</span>
            <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-indigo-700 mt-2">
            {techStats.totalAssignedInRange > 0
              ? Math.round((techStats.totalCompletedInRange / techStats.totalAssignedInRange) * 100)
              : 100}%
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            On-time job completion benchmark
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search technician by name, phone, skill..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label className="text-xs text-slate-500 font-medium whitespace-nowrap">Duty Status:</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-medium text-slate-700"
          >
            <option value="ALL">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Assigned">Assigned</option>
            <option value="Busy">Busy</option>
            <option value="Offline">Offline</option>
          </select>
        </div>
      </div>

      {/* Technician Scorecard Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Technicians Productivity & Service Matrix ({techStats.filteredList.length})
          </h3>
          <span className="text-xs text-slate-500">
            Workload execution and customer satisfaction score
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-semibold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Technician</th>
                <th className="px-4 py-3">Specializations</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-center">Rating</th>
                <th className="px-4 py-3 text-center">Assigned in Range</th>
                <th className="px-4 py-3 text-center">Completed in Range</th>
                <th className="px-4 py-3 text-right">Revenue Fulfilled</th>
                <th className="px-4 py-3 text-center">Lifetime Jobs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {techStats.filteredList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400 text-xs">
                    No technicians found matching current criteria.
                  </td>
                </tr>
              ) : (
                techStats.filteredList.map(({ tech, assignedCount, completedCount, revenueHandled, lifetimeCompleted }) => (
                  <tr key={tech.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{tech.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{tech.phone}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs">
                      {tech.specialization && tech.specialization.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {tech.specialization.map((s) => (
                            <span
                              key={s}
                              className="px-1.5 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-medium"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      ) : (
                        'General Hardware'
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Badge status={tech.currentStatus} size="sm" />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="font-bold text-amber-600">★ {tech.rating || '5.0'}</span>
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-slate-700">
                      {assignedCount}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-700">
                      {completedCount}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      {formatINR(revenueHandled)}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-blue-700">
                      {lifetimeCompleted}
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
