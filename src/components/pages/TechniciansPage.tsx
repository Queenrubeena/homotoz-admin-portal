import React, { useState, useMemo } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { useAuth } from '../../context/AuthContext';
import { Technician, TechnicianStatus, ProductCategory, Order, ServiceComplaintRequest } from '../../types';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { TechnicianDetailsModal } from '../common/TechnicianDetailsModal';
import {
  Users,
  UserCheck,
  UserX,
  UserPlus,
  Plus,
  Search,
  Phone,
  Mail,
  Briefcase,
  Star,
  MapPin,
  CheckCircle2,
  Clock,
  Eye,
  Edit2,
  Calendar,
  Layers,
  ShoppingBag,
  Wrench,
  Power,
  Filter,
  RotateCcw,
  LayoutGrid,
  List,
  ShieldCheck,
  AlertTriangle,
  ChevronRight,
  Sparkles,
  Award,
  Check
} from 'lucide-react';

const TECHNICIAN_STATUSES: TechnicianStatus[] = ['Available', 'Assigned', 'Busy', 'Offline', 'Inactive'];

const ALL_CATEGORIES: ProductCategory[] = [
  'CCTV',
  'Door Lock',
  'Home Security',
  'Home Automation',
  'Motorized Gate'
];

const AVAILABILITY_OPTIONS = ['Full-Time', 'Part-Time', 'On-Call'];

export const TechniciansPage: React.FC = () => {
  const {
    technicians,
    addTechnician,
    updateTechnician,
    updateTechnicianStatus,
    toggleTechnicianActive,
    orders,
    serviceComplaints,
    searchQuery: globalSearchQuery
  } = useAdminData();

  const { isSuperAdmin, hasPermission } = useAuth();

  const canCreate = isSuperAdmin || hasPermission('technicians', 'create');
  const canEdit = isSuperAdmin || hasPermission('technicians', 'edit');

  // View mode
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Search & Filters
  const [localSearch, setLocalSearch] = useState<string>('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('All');
  const [selectedSpecFilter, setSelectedSpecFilter] = useState<string>('All');
  const [selectedAreaFilter, setSelectedAreaFilter] = useState<string>('All');
  const [selectedAvailabilityFilter, setSelectedAvailabilityFilter] = useState<string>('All');

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [editingTechnician, setEditingTechnician] = useState<Technician | null>(null);
  const [selectedTechnicianForDetails, setSelectedTechnicianForDetails] = useState<Technician | null>(null);
  const [deactivateConfirmTech, setDeactivateConfirmTech] = useState<Technician | null>(null);

  // Form State
  const [formData, setFormData] = useState<{
    name: string;
    phone: string;
    email: string;
    specialization: ProductCategory[];
    experienceYears: number;
    currentStatus: TechnicianStatus;
    isActive: boolean;
    serviceArea: string;
    availability: string;
    photoUrl: string;
    emergencyPhone: string;
    address: string;
    idProofNumber: string;
    notes: string;
  }>({
    name: '',
    phone: '',
    email: '',
    specialization: ['CCTV'],
    experienceYears: 3,
    currentStatus: 'Available',
    isActive: true,
    serviceArea: 'Bengaluru Core',
    availability: 'Full-Time',
    photoUrl: '',
    emergencyPhone: '',
    address: '',
    idProofNumber: '',
    notes: ''
  });

  const [formErrors, setFormErrors] = useState<{ name?: string; phone?: string; specialization?: string }>({});

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      email: '',
      specialization: ['CCTV'],
      experienceYears: 3,
      currentStatus: 'Available',
      isActive: true,
      serviceArea: 'Bengaluru Core',
      availability: 'Full-Time',
      photoUrl: '',
      emergencyPhone: '',
      address: '',
      idProofNumber: '',
      notes: ''
    });
    setFormErrors({});
  };

  const openAddModal = () => {
    resetForm();
    setIsAddModalOpen(true);
  };

  const openEditModal = (tech: Technician) => {
    setEditingTechnician(tech);
    setFormData({
      name: tech.name || '',
      phone: tech.phone || '',
      email: tech.email || '',
      specialization: tech.specialization || ['CCTV'],
      experienceYears: tech.experienceYears || 1,
      currentStatus: tech.currentStatus || 'Available',
      isActive: tech.isActive !== false,
      serviceArea: tech.serviceArea || tech.currentLocation || 'Bengaluru Core',
      availability: tech.availability || 'Full-Time',
      photoUrl: tech.photoUrl || tech.avatarUrl || '',
      emergencyPhone: tech.emergencyPhone || '',
      address: tech.address || '',
      idProofNumber: tech.idProofNumber || '',
      notes: tech.notes || ''
    });
    setFormErrors({});
  };

  const handleSpecToggle = (cat: ProductCategory) => {
    setFormData((prev) => {
      const currentSpecs = prev.specialization || [];
      const exists = currentSpecs.includes(cat);
      if (exists) {
        if (currentSpecs.length <= 1) return prev; // Keep at least one
        return { ...prev, specialization: currentSpecs.filter((c) => c !== cat) };
      } else {
        return { ...prev, specialization: [...currentSpecs, cat] };
      }
    });
  };

  const validateForm = () => {
    const errors: { name?: string; phone?: string; specialization?: string } = {};
    if (!formData.name.trim()) errors.name = 'Technician name is required';
    if (!formData.phone.trim()) errors.phone = 'Valid phone number is required';
    if ((formData.specialization || []).length === 0) errors.specialization = 'Select at least one category skill';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload = {
      name: formData.name.trim(),
      phone: formData.phone.trim(),
      email: formData.email.trim(),
      specialization: formData.specialization,
      experienceYears: Number(formData.experienceYears) || 1,
      currentStatus: formData.currentStatus,
      isActive: formData.isActive,
      serviceArea: formData.serviceArea.trim() || 'Bengaluru Core',
      currentLocation: formData.serviceArea.trim() || 'Bengaluru Core',
      availability: formData.availability,
      photoUrl: formData.photoUrl.trim() || undefined,
      avatarUrl: formData.photoUrl.trim() || undefined,
      emergencyPhone: formData.emergencyPhone.trim() || undefined,
      address: formData.address.trim() || undefined,
      idProofNumber: formData.idProofNumber.trim() || undefined,
      notes: formData.notes.trim() || undefined
    };

    if (editingTechnician) {
      updateTechnician(editingTechnician.id, payload);
      setEditingTechnician(null);
    } else {
      addTechnician(payload);
      setIsAddModalOpen(false);
    }
    resetForm();
  };

  // Extract unique service areas from real data
  const uniqueServiceAreas = useMemo(() => {
    const areas = new Set<string>();
    technicians.forEach((t) => {
      if (t.serviceArea) areas.add(t.serviceArea);
      if (t.currentLocation) areas.add(t.currentLocation);
    });
    return Array.from(areas);
  }, [technicians]);

  // Real-time Summary Card Counts
  const summaryCounts = useMemo(() => {
    const total = technicians.length;
    const activeTechs = technicians.filter((t) => t.isActive !== false);
    const available = activeTechs.filter((t) => t.currentStatus === 'Available').length;
    const busy = activeTechs.filter((t) => t.currentStatus === 'Busy' || t.currentStatus === 'Assigned').length;
    const offline = activeTechs.filter((t) => t.currentStatus === 'Offline').length;
    const inactive = technicians.filter((t) => t.isActive === false || t.currentStatus === 'Inactive').length;

    return { total, available, busy, offline, inactive };
  }, [technicians]);

  // Filtered List
  const filteredTechnicians = useMemo(() => {
    const query = (localSearch || globalSearchQuery).toLowerCase().trim();

    return technicians.filter((t) => {
      // Status Filter
      let matchStatus = true;
      if (selectedStatusFilter === 'Available') {
        matchStatus = t.isActive !== false && t.currentStatus === 'Available';
      } else if (selectedStatusFilter === 'Busy') {
        matchStatus = t.isActive !== false && (t.currentStatus === 'Busy' || t.currentStatus === 'Assigned');
      } else if (selectedStatusFilter === 'Offline') {
        matchStatus = t.isActive !== false && t.currentStatus === 'Offline';
      } else if (selectedStatusFilter === 'Inactive') {
        matchStatus = t.isActive === false || t.currentStatus === 'Inactive';
      }

      // Specialization Filter
      const matchSpec =
        selectedSpecFilter === 'All' ||
        t.specialization?.some((s) => (s || '').toLowerCase() === selectedSpecFilter.toLowerCase());

      // Service Area Filter
      const matchArea =
        selectedAreaFilter === 'All' ||
        (t.serviceArea && t.serviceArea.toLowerCase() === selectedAreaFilter.toLowerCase()) ||
        (t.currentLocation && t.currentLocation.toLowerCase() === selectedAreaFilter.toLowerCase());

      // Availability Filter
      const matchAvailability =
        selectedAvailabilityFilter === 'All' ||
        (t.availability && t.availability.toLowerCase() === selectedAvailabilityFilter.toLowerCase());

      // Search Query
      const matchQuery =
        !query ||
        (t.name ? t.name.toLowerCase().includes(query) : false) ||
        (t.phone ? t.phone.toLowerCase().includes(query) : false) ||
        (t.id ? t.id.toLowerCase().includes(query) : false) ||
        (t.email && t.email.toLowerCase().includes(query)) ||
        (t.serviceArea && t.serviceArea.toLowerCase().includes(query)) ||
        (t.currentLocation && t.currentLocation.toLowerCase().includes(query)) ||
        t.specialization?.some((s) => (s || '').toLowerCase().includes(query));

      return matchStatus && matchSpec && matchArea && matchAvailability && matchQuery;
    });
  }, [
    technicians,
    selectedStatusFilter,
    selectedSpecFilter,
    selectedAreaFilter,
    selectedAvailabilityFilter,
    localSearch,
    globalSearchQuery
  ]);

  // Helper to find currently assigned active order for a technician
  const getAssignedActiveOrder = (tech: Technician): Order | undefined => {
    const techLowerName = (tech.name || '').toLowerCase();
    return orders.find(
      (o) =>
        (o.technicianId === tech.id || (techLowerName && o.technicianName?.toLowerCase() === techLowerName)) &&
        o.status !== 'Completed' &&
        o.status !== 'Cancelled'
    );
  };

  const getStatusPill = (status: TechnicianStatus, isActive: boolean) => {
    if (!isActive || status === 'Inactive') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
          Inactive
        </span>
      );
    }
    switch (status) {
      case 'Available':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Available
          </span>
        );
      case 'Busy':
      case 'Assigned':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            Busy
          </span>
        );
      case 'Offline':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            Offline
          </span>
        );
    }
  };

  const resetAllFilters = () => {
    setLocalSearch('');
    setSelectedStatusFilter('All');
    setSelectedSpecFilter('All');
    setSelectedAreaFilter('All');
    setSelectedAvailabilityFilter('All');
  };

  return (
    <div className="space-y-6">
      
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">Technician Management</h1>
            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              Field Workforce
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage certified field engineers, track live on-duty availability, specializations, and service dispatches.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canCreate && (
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm shadow-blue-600/20 transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Onboard Technician
            </button>
          )}
        </div>
      </div>

      {/* Real Firestore Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div 
          onClick={() => setSelectedStatusFilter('All')}
          className={`p-4 rounded-xl border transition-all cursor-pointer ${
            selectedStatusFilter === 'All'
              ? 'bg-blue-50/60 border-blue-300 ring-2 ring-blue-500/20'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Total Technicians</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{summaryCounts.total}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Registered Roster</div>
        </div>

        <div 
          onClick={() => setSelectedStatusFilter('Available')}
          className={`p-4 rounded-xl border transition-all cursor-pointer ${
            selectedStatusFilter === 'Available'
              ? 'bg-emerald-50/60 border-emerald-300 ring-2 ring-emerald-500/20'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Available Now</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <div className="text-2xl font-bold text-emerald-600 mt-2">{summaryCounts.available}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Ready for Dispatch</div>
        </div>

        <div 
          onClick={() => setSelectedStatusFilter('Busy')}
          className={`p-4 rounded-xl border transition-all cursor-pointer ${
            selectedStatusFilter === 'Busy'
              ? 'bg-amber-50/60 border-amber-300 ring-2 ring-amber-500/20'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Busy / On Job</span>
            <Briefcase className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-600 mt-2">{summaryCounts.busy}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Assigned Orders</div>
        </div>

        <div 
          onClick={() => setSelectedStatusFilter('Offline')}
          className={`p-4 rounded-xl border transition-all cursor-pointer ${
            selectedStatusFilter === 'Offline'
              ? 'bg-slate-100 border-slate-400 ring-2 ring-slate-400/20'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Offline</span>
            <Clock className="w-4 h-4 text-slate-500" />
          </div>
          <div className="text-2xl font-bold text-slate-700 mt-2">{summaryCounts.offline}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Off Duty / Rest</div>
        </div>

        <div 
          onClick={() => setSelectedStatusFilter('Inactive')}
          className={`p-4 rounded-xl border transition-all cursor-pointer ${
            selectedStatusFilter === 'Inactive'
              ? 'bg-rose-50/60 border-rose-300 ring-2 ring-rose-500/20'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Inactive</span>
            <UserX className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold text-rose-600 mt-2">{summaryCounts.inactive}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Deactivated Accounts</div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          
          {/* Search Box */}
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search technicians by name, phone, email, specialization, service hub..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 focus:bg-white text-slate-800"
            />
          </div>

          {/* View Mode Toggle & Reset */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                }`}
                title="Table View"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === 'grid' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                }`}
                title="Grid Cards View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={resetAllFilters}
              className="px-3 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          </div>
        </div>

        {/* Filter Dropdowns Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1 border-t border-slate-100">
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Status</label>
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">All Statuses ({technicians.length})</option>
              <option value="Available">Available ({summaryCounts.available})</option>
              <option value="Busy">Busy ({summaryCounts.busy})</option>
              <option value="Offline">Offline ({summaryCounts.offline})</option>
              <option value="Inactive">Inactive ({summaryCounts.inactive})</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Specialization / Skill</label>
            <select
              value={selectedSpecFilter}
              onChange={(e) => setSelectedSpecFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">All Specializations</option>
              {ALL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Service Area / Hub</label>
            <select
              value={selectedAreaFilter}
              onChange={(e) => setSelectedAreaFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">All Service Areas</option>
              {uniqueServiceAreas.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Availability Type</label>
            <select
              value={selectedAvailabilityFilter}
              onChange={(e) => setSelectedAvailabilityFilter(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none"
            >
              <option value="All">All Availabilities</option>
              {AVAILABILITY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Directory Content */}
      {filteredTechnicians.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center shadow-xs">
          <div className="w-14 h-14 mx-auto rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
            <UserCheck className="w-7 h-7 text-blue-500" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No field technicians found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            {technicians.length === 0
              ? 'No technicians added yet. Onboard your first field technician to begin assigning installations and service requests.'
              : 'No technicians match your search query and selected filter criteria.'}
          </p>
          {technicians.length === 0 && canCreate ? (
            <button
              onClick={openAddModal}
              className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              Onboard First Technician
            </button>
          ) : (
            <button
              onClick={resetAllFilters}
              className="mt-4 px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : viewMode === 'table' ? (
        
        /* Table View */
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-500 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Technician</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Specializations</th>
                  <th className="px-4 py-3">Service Area</th>
                  <th className="px-4 py-3">Experience</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Current Assignment</th>
                  <th className="px-4 py-3 text-center">Completed</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTechnicians.map((tech) => {
                  const assignedOrder = getAssignedActiveOrder(tech);

                  return (
                    <tr key={tech.id} className="hover:bg-slate-50/80 transition-colors">
                      
                      {/* Name & Avatar */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 font-bold text-xs flex items-center justify-center border border-blue-200 shrink-0 overflow-hidden">
                            {tech.photoUrl || tech.avatarUrl ? (
                              <img
                                src={tech.photoUrl || tech.avatarUrl}
                                alt={tech.name}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              tech.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <div>
                            <button
                              onClick={() => setSelectedTechnicianForDetails(tech)}
                              className="font-bold text-slate-900 hover:text-blue-600 text-left transition-colors cursor-pointer"
                            >
                              {tech.name}
                            </button>
                            <div className="text-[10px] font-mono text-slate-400">{tech.id}</div>
                          </div>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="px-4 py-3 text-slate-700">
                        <div className="font-medium flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {tech.phone}
                        </div>
                        {tech.email && (
                          <div className="text-[11px] text-slate-400 truncate max-w-[140px] flex items-center gap-1.5 mt-0.5">
                            <Mail className="w-3 h-3 text-slate-400" />
                            {tech.email}
                          </div>
                        )}
                      </td>

                      {/* Specializations */}
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1 max-w-[180px]">
                          {tech.specialization?.map((spec) => (
                            <span
                              key={spec}
                              className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-100"
                            >
                              {spec}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Service Area */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 font-medium text-slate-700">
                          <MapPin className="w-3 h-3 text-purple-500 shrink-0" />
                          <span>{tech.serviceArea || tech.currentLocation || 'Bengaluru Core'}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          {tech.availability || 'Full-Time'}
                        </span>
                      </td>

                      {/* Experience */}
                      <td className="px-4 py-3">
                        <span className="font-semibold text-slate-800">{tech.experienceYears} yrs</span>
                        <div className="text-[10px] text-amber-600 flex items-center gap-0.5 font-semibold mt-0.5">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          {tech.rating || 5.0}
                        </div>
                      </td>

                      {/* Current Status Dropdown */}
                      <td className="px-4 py-3">
                        <select
                          value={tech.currentStatus}
                          onChange={(e) => updateTechnicianStatus(tech.id, e.target.value as TechnicianStatus)}
                          disabled={!canEdit || !tech.isActive}
                          className="text-[11px] font-semibold bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:border-blue-500 disabled:opacity-60 cursor-pointer"
                        >
                          <option value="Available">Available</option>
                          <option value="Busy">Busy</option>
                          <option value="Offline">Offline</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                      </td>

                      {/* Current Assignment */}
                      <td className="px-4 py-3">
                        {assignedOrder ? (
                          <div>
                            <div className="font-bold text-blue-600 flex items-center gap-1">
                              <ShoppingBag className="w-3 h-3" />
                              {assignedOrder.id}
                            </div>
                            <div className="text-[10px] text-slate-500 truncate max-w-[130px]">
                              {assignedOrder.customerName}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">None (Idle)</span>
                        )}
                      </td>

                      {/* Completed Count */}
                      <td className="px-4 py-3 text-center">
                        <span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100 text-xs">
                          {tech.completedJobsCount || 0}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedTechnicianForDetails(tech)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="View Technician Profile"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {canEdit && (
                            <>
                              <button
                                onClick={() => openEditModal(tech)}
                                className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                                title="Edit Profile"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => toggleTechnicianActive(tech.id)}
                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                  tech.isActive
                                    ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                                    : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                                }`}
                                title={tech.isActive ? 'Deactivate' : 'Activate'}
                              >
                                <Power className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        
        /* Grid Cards View */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredTechnicians.map((tech) => {
            const assignedOrder = getAssignedActiveOrder(tech);

            return (
              <div
                key={tech.id}
                className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 font-bold flex items-center justify-center border border-blue-200 text-sm overflow-hidden">
                        {tech.photoUrl || tech.avatarUrl ? (
                          <img
                            src={tech.photoUrl || tech.avatarUrl}
                            alt={tech.name}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          tech.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-slate-900">{tech.name}</div>
                        <div className="text-[10px] font-mono text-slate-400">{tech.id}</div>
                      </div>
                    </div>

                    {getStatusPill(tech.currentStatus, tech.isActive)}
                  </div>

                  {/* Contact & Location */}
                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-medium text-slate-800">{tech.phone}</span>
                    </div>
                    {tech.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-slate-500 truncate">{tech.email}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                      <span className="text-slate-700 font-medium">
                        {tech.serviceArea || tech.currentLocation || 'Bengaluru Core'}
                      </span>
                      <span className="text-slate-400">• {tech.availability || 'Full-Time'}</span>
                    </div>
                  </div>

                  {/* Specializations */}
                  <div className="mt-3">
                    <div className="text-[10px] text-slate-400 font-semibold uppercase mb-1">
                      Certifications & Skills
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {tech.specialization?.map((spec) => (
                        <span
                          key={spec}
                          className="px-2 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-100"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Metrics Strip */}
                  <div className="mt-4 p-3 bg-slate-50 rounded-lg border border-slate-100 grid grid-cols-3 gap-2 text-center text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Exp</span>
                      <strong className="text-slate-800">{tech.experienceYears} yrs</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Rating</span>
                      <strong className="text-amber-600 flex items-center justify-center gap-0.5">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        {tech.rating || 5.0}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Completed</span>
                      <strong className="text-emerald-700">{tech.completedJobsCount || 0}</strong>
                    </div>
                  </div>

                  {/* Current Active Assignment */}
                  {assignedOrder && (
                    <div className="mt-3 p-2.5 bg-blue-50/70 rounded-lg border border-blue-100 text-xs">
                      <div className="text-[10px] text-blue-600 font-bold uppercase tracking-wider flex items-center gap-1">
                        <ShoppingBag className="w-3 h-3" />
                        Live Job: {assignedOrder.id}
                      </div>
                      <div className="text-slate-800 font-medium mt-0.5 truncate">{assignedOrder.customerName}</div>
                      <div className="text-[10px] text-slate-500 truncate">{assignedOrder.serviceAddress}</div>
                    </div>
                  )}
                </div>

                {/* Bottom Actions */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => setSelectedTechnicianForDetails(tech)}
                    className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    View Details
                  </button>

                  <div className="flex items-center gap-1">
                    {canEdit && (
                      <>
                        <button
                          onClick={() => openEditModal(tech)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                          title="Edit Profile"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => toggleTechnicianActive(tech.id)}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            tech.isActive
                              ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                              : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                          }`}
                          title={tech.isActive ? 'Deactivate' : 'Activate'}
                        >
                          <Power className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Technician Details Modal */}
      {selectedTechnicianForDetails && (
        <TechnicianDetailsModal
          technician={selectedTechnicianForDetails}
          orders={orders}
          serviceComplaints={serviceComplaints}
          onClose={() => setSelectedTechnicianForDetails(null)}
          onEdit={(t) => {
            setSelectedTechnicianForDetails(null);
            openEditModal(t);
          }}
          onToggleActive={(id) => {
            toggleTechnicianActive(id);
            setSelectedTechnicianForDetails((prev) =>
              prev && prev.id === id ? { ...prev, isActive: !prev.isActive } : prev
            );
          }}
          onStatusChange={(id, st) => {
            updateTechnicianStatus(id, st);
            setSelectedTechnicianForDetails((prev) =>
              prev && prev.id === id ? { ...prev, currentStatus: st } : prev
            );
          }}
        />
      )}

      {/* Add / Edit Technician Modal */}
      <Modal
        isOpen={isAddModalOpen || editingTechnician !== null}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingTechnician(null);
          resetForm();
        }}
        title={editingTechnician ? `Edit Technician (${editingTechnician.id})` : 'Onboard Field Technician'}
        subtitle="Manage contact details, skill categories, service territory, and roster presence."
        maxWidth="2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Arun Kumar"
                className={`w-full px-3 py-2 text-xs border rounded-lg focus:outline-none focus:border-blue-500 ${
                  formErrors.name ? 'border-rose-400 bg-rose-50' : 'border-slate-200'
                }`}
              />
              {formErrors.name && <span className="text-[10px] text-rose-500 mt-0.5 block">{formErrors.name}</span>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+91 98860 12345"
                className={`w-full px-3 py-2 text-xs border rounded-lg focus:outline-none focus:border-blue-500 ${
                  formErrors.phone ? 'border-rose-400 bg-rose-50' : 'border-slate-200'
                }`}
              />
              {formErrors.phone && <span className="text-[10px] text-rose-500 mt-0.5 block">{formErrors.phone}</span>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="arun.field@homotoz.com"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Phone</label>
              <input
                type="text"
                value={formData.emergencyPhone}
                onChange={(e) => setFormData({ ...formData, emergencyPhone: e.target.value })}
                placeholder="+91 94480 54321"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Specialization Pills */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Certified Categories & Specializations *
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_CATEGORIES.map((cat) => {
                const isSelected = formData.specialization.includes(cat);
                return (
                  <button
                    type="button"
                    key={cat}
                    onClick={() => handleSpecToggle(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                    {cat}
                  </button>
                );
              })}
            </div>
            {formErrors.specialization && (
              <span className="text-[10px] text-rose-500 mt-1 block">{formErrors.specialization}</span>
            )}
          </div>

          {/* Operational Area & Availability */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Service Area / Hub</label>
              <input
                type="text"
                value={formData.serviceArea}
                onChange={(e) => setFormData({ ...formData, serviceArea: e.target.value })}
                placeholder="e.g. South Zone / Whitefield"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Experience (Years)</label>
              <input
                type="number"
                min="0"
                max="40"
                value={formData.experienceYears}
                onChange={(e) => setFormData({ ...formData, experienceYears: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Availability Roster</label>
              <select
                value={formData.availability}
                onChange={(e) => setFormData({ ...formData, availability: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 bg-white"
              >
                {AVAILABILITY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Status & Photo URL */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Status</label>
              <select
                value={formData.currentStatus}
                onChange={(e) => setFormData({ ...formData, currentStatus: e.target.value as TechnicianStatus })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 bg-white"
              >
                <option value="Available">Available (Ready for Dispatch)</option>
                <option value="Busy">Busy (On Job)</option>
                <option value="Offline">Offline</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Profile Photo / Avatar URL</label>
              <input
                type="url"
                value={formData.photoUrl}
                onChange={(e) => setFormData({ ...formData, photoUrl: e.target.value })}
                placeholder="https://images.unsplash.com/photo-..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* ID Proof & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Govt ID / Aadhaar / Tech Ref</label>
              <input
                type="text"
                value={formData.idProofNumber}
                onChange={(e) => setFormData({ ...formData, idProofNumber: e.target.value })}
                placeholder="e.g. AADHAAR-XXXX-8921"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Base Address</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="e.g. Indiranagar, Bengaluru"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Internal Notes & Skill Remarks</label>
            <textarea
              rows={2}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="e.g. Expert in Hikvision PTZ cameras and Yale biometric digital locks."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Active Status Toggle */}
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-800 block">Account Active Status</span>
              <span className="text-[11px] text-slate-500">
                Inactive technicians cannot be selected for new order dispatches.
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {/* Modal Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setIsAddModalOpen(false);
                setEditingTechnician(null);
                resetForm();
              }}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm shadow-blue-600/20 transition-colors cursor-pointer"
            >
              {editingTechnician ? 'Save Technician Changes' : 'Onboard Field Technician'}
            </button>
          </div>

        </form>
      </Modal>

    </div>
  );
};
