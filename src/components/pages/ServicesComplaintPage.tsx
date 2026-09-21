import React, { useState, useMemo } from 'react';
import { useAdminData } from '../../context/AdminDataContext';
import { 
  ServiceItem, 
  ProductCategory, 
  ServiceUnitType, 
  ServiceComplaintRequest,
  CatalogReadinessFilter,
  CatalogItemAudit 
} from '../../types';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { QuickPriceModal } from '../products/QuickPriceModal';
import { QuickImageReplaceModal } from '../catalog/QuickImageReplaceModal';
import { CatalogReadinessAudit } from '../catalog/CatalogReadinessAudit';
import { useCatalogReadiness, isItemMissingPrice, isItemMissingImage, isItemMissingCategoryOrVariant } from '../../hooks/useCatalogReadiness';
import {
  Wrench,
  Plus,
  Search,
  Filter,
  Eye,
  Edit2,
  Trash2,
  AlertCircle,
  Clock,
  CheckCircle2,
  XCircle,
  Tag,
  DollarSign,
  ShieldAlert,
  SlidersHorizontal,
  Layers,
  ChevronRight,
  Info,
  Camera,
  Lock,
  Shield,
  Cpu,
  ArrowUpDown,
  Calculator,
  Sparkles,
  Check,
  X,
  AlertTriangle,
  UserCheck,
  FileText,
  Phone,
  Calendar,
  Zap,
  HelpCircle,
  ImageIcon,
  Upload
} from 'lucide-react';

const EXACT_SERVICE_CATEGORIES: ProductCategory[] = [
  'CCTV',
  'Home Security',
  'Door Lock',
  'Home Automation',
  'Motorized Gate'
];

const CATEGORY_ICONS: Record<ProductCategory, React.ElementType> = {
  CCTV: Camera,
  'Home Security': Shield,
  'Door Lock': Lock,
  'Home Automation': Cpu,
  'Motorized Gate': Layers
};

const POPULAR_UNIT_TYPES: ServiceUnitType[] = [
  'Per Camera',
  'Per Lock',
  'Per VDP',
  'Per ADP',
  'Per Access Control',
  'Per Intercom',
  'Per Networking Line',
  'Per Biometric',
  'Per Touch Panel',
  'Per Curtain Motor',
  'Per Blinds Motor',
  'Per Alarm System',
  'Per Projector',
  'Per Home Theater Projector System',
  'Per Sound System',
  'Per PA System',
  'Per Motor',
  'Per Boom Barrier',
  'Per Point / Sensor',
  'Per Device',
  'Per Line',
  'Per Visit',
  'Per Gate',
  'Fixed Rate'
];

export const ServicesComplaintPage: React.FC = () => {
  const {
    services,
    addService,
    updateService,
    toggleServiceActive,
    deleteService,
    serviceComplaints,
    updateComplaintStatus,
    addComplaintRequest,
    technicians,
    settings,
    searchQuery: globalSearchQuery,
    addToast
  } = useAdminData();

  // Navigation & Sub-views
  const [activeTab, setActiveTab] = useState<'catalog' | 'tickets'>('catalog');

  // Filter & Search State
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedUnitType, setSelectedUnitType] = useState<string>('All');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [localSearch, setLocalSearch] = useState<string>('');
  const [sortBy, setSortBy] = useState<'newest' | 'name-asc' | 'price-asc' | 'price-desc'>('newest');

  // Catalog Readiness filter and modal states
  const [readinessFilter, setReadinessFilter] = useState<CatalogReadinessFilter>('all');
  const [quickPriceService, setQuickPriceService] = useState<ServiceItem | null>(null);
  const [quickImageService, setQuickImageService] = useState<ServiceItem | null>(null);

  // Catalog Readiness Audit Hook for Services
  const { serviceStats, serviceAudits, filterItems } = useCatalogReadiness([], services);
  const flaggedServices = useMemo(() => serviceAudits.filter((a) => !a.isReady), [serviceAudits]);

  // Modals state
  const [isAddServiceModalOpen, setIsAddServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [viewingService, setViewingService] = useState<ServiceItem | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Ticket & Complaint dispatch modal states
  const [isLogComplaintModalOpen, setIsLogComplaintModalOpen] = useState(false);
  const [selectedComplaintForDispatch, setSelectedComplaintForDispatch] = useState<ServiceComplaintRequest | null>(null);
  const [selectedTechForDispatch, setSelectedTechForDispatch] = useState<string>('');

  // Service Form State
  const [serviceFormData, setServiceFormData] = useState({
    category: 'CCTV' as ProductCategory,
    serviceName: '',
    brand: 'Homotoz',
    variant: 'Standard Service',
    unitType: 'Per Camera' as ServiceUnitType | string,
    pricePerUnit: 199,
    gstPercent: 18,
    imageUrl: '',
    description: '',
    estimatedDuration: '30 - 45 mins',
    isActive: true
  });

  // Simulator quantity inside Modal
  const [simulationQty, setSimulationQty] = useState<number>(4);

  // Ticket Form State
  const [complaintFormData, setComplaintFormData] = useState({
    customerName: '',
    customerPhone: '',
    category: 'CCTV' as ProductCategory,
    serviceName: 'CCTV Camera Check-Up & Alignment',
    issueDescription: '',
    amount: 199,
    status: 'Open' as ServiceComplaintRequest['status'],
    urgency: 'Standard' as ServiceComplaintRequest['urgency'],
    technicianName: ''
  });

  // Auto-calculated fields for Service Form
  const formGstAmount = useMemo(() => {
    const base = Number(serviceFormData.pricePerUnit) || 0;
    const gst = Number(serviceFormData.gstPercent) || 0;
    return Math.round((base * gst) / 100);
  }, [serviceFormData.pricePerUnit, serviceFormData.gstPercent]);

  const formFinalPrice = useMemo(() => {
    const base = Number(serviceFormData.pricePerUnit) || 0;
    return base + formGstAmount;
  }, [serviceFormData.pricePerUnit, formGstAmount]);

  // Simulation calculations
  const simSubtotal = useMemo(() => {
    const base = Number(serviceFormData.pricePerUnit) || 0;
    return base * simulationQty;
  }, [serviceFormData.pricePerUnit, simulationQty]);

  const simGst = useMemo(() => {
    const gst = Number(serviceFormData.gstPercent) || 0;
    return Math.round((simSubtotal * gst) / 100);
  }, [simSubtotal, serviceFormData.gstPercent]);

  const simTotal = useMemo(() => {
    return simSubtotal + simGst;
  }, [simSubtotal, simGst]);

  const resetServiceForm = () => {
    setServiceFormData({
      category: 'CCTV',
      serviceName: '',
      brand: 'Homotoz',
      variant: 'Standard Service',
      unitType: 'Per Camera',
      pricePerUnit: 199,
      gstPercent: 18,
      imageUrl: '',
      description: 'Technician check-up, inspection and service/labour charge only. Material, product and replacement parts are charged separately if required.',
      estimatedDuration: '30 - 45 mins',
      isActive: true
    });
    setSimulationQty(4);
  };

  const openAddServiceModal = () => {
    resetServiceForm();
    setIsAddServiceModalOpen(true);
  };

  const openEditServiceModal = (service: ServiceItem) => {
    const base = service.pricePerUnit ?? service.servicePrice ?? service.basePrice ?? 0;
    const gst = service.gstPercent ?? service.gstRate ?? (settings?.defaultServiceGst ?? 18);
    setEditingService(service);
    setServiceFormData({
      category: service.category || service.categoryName,
      serviceName: service.serviceName,
      brand: service.brand || 'Homotoz',
      variant: service.variant || 'Standard Service',
      unitType: service.unitType || 'Per Camera',
      pricePerUnit: base,
      gstPercent: gst,
      imageUrl: service.imageUrl || '',
      description: service.description || '',
      estimatedDuration: service.estimatedDuration || '30 - 45 mins',
      isActive: service.isActive
    });
    setSimulationQty(4);
  };

  const handleServiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceFormData.serviceName.trim() || serviceFormData.pricePerUnit <= 0) return;

    const base = Number(serviceFormData.pricePerUnit) || 0;
    const gst = Number(serviceFormData.gstPercent) || 0;
    const calcFinal = Math.round(base + (base * gst) / 100);

    if (editingService) {
      await updateService(editingService.id, {
        serviceName: serviceFormData.serviceName.trim(),
        category: serviceFormData.category,
        categoryName: serviceFormData.category,
        brand: serviceFormData.brand,
        variant: serviceFormData.variant,
        unitType: serviceFormData.unitType,
        pricePerUnit: base,
        servicePrice: base,
        gstPercent: gst,
        gstRate: gst,
        gstAmount: Math.round((base * gst) / 100),
        finalPrice: calcFinal,
        finalCustomerPrice: calcFinal,
        imageUrl: serviceFormData.imageUrl || editingService.imageUrl || '',
        description: serviceFormData.description.trim(),
        estimatedDuration: serviceFormData.estimatedDuration.trim() || '30 - 45 mins',
        isActive: serviceFormData.isActive
      });
      setEditingService(null);
    } else {
      await addService({
        serviceId: '',
        categoryId: '',
        categoryName: serviceFormData.category,
        category: serviceFormData.category,
        serviceName: serviceFormData.serviceName.trim(),
        brand: serviceFormData.brand,
        variant: serviceFormData.variant,
        unitType: serviceFormData.unitType,
        pricePerUnit: base,
        servicePrice: base,
        gstPercent: gst,
        gstRate: gst,
        gstAmount: Math.round((base * gst) / 100),
        finalPrice: calcFinal,
        finalCustomerPrice: calcFinal,
        imageUrl: serviceFormData.imageUrl || '',
        description: serviceFormData.description.trim() || 'Technician diagnostic check-up and standard inspection service.',
        estimatedDuration: serviceFormData.estimatedDuration.trim() || '30 - 45 mins',
        isActive: serviceFormData.isActive,
        isComplaintService: true
      });
      setIsAddServiceModalOpen(false);
    }
    resetServiceForm();
  };

  // Quick Price Update Handler for Services
  const handleQuickPriceServiceUpdate = async (
    serviceId: string,
    newBasePrice: number,
    newGstPercent: number,
    newUnitType: any
  ) => {
    const existing = services.find((s) => s.id === serviceId);
    if (!existing) return;

    const gstAmt = Math.round((newBasePrice * newGstPercent) / 100);
    const finalPrice = newBasePrice + gstAmt;

    await updateService(serviceId, {
      pricePerUnit: newBasePrice,
      servicePrice: newBasePrice,
      gstPercent: newGstPercent,
      gstRate: newGstPercent,
      gstAmount: gstAmt,
      finalPrice,
      finalCustomerPrice: finalPrice,
      unitType: newUnitType
    });
  };

  // Quick Image Save Handler for Services
  const handleQuickImageServiceSave = async (serviceId: string, file: File) => {
    await updateService(serviceId, {}, file);
  };

  // Complaint Submit
  const handleLogComplaintSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintFormData.customerName.trim() || !complaintFormData.customerPhone.trim()) return;

    addComplaintRequest({
      customerName: complaintFormData.customerName.trim(),
      customerPhone: complaintFormData.customerPhone.trim(),
      category: complaintFormData.category,
      serviceName: complaintFormData.serviceName,
      issueDescription: complaintFormData.issueDescription.trim() || 'Standard diagnostic inspection requested.',
      amount: Number(complaintFormData.amount) >= 0 ? Number(complaintFormData.amount) : 0,
      status: complaintFormData.status,
      urgency: complaintFormData.urgency,
      technicianName: complaintFormData.technicianName || undefined
    });

    setIsLogComplaintModalOpen(false);
    setComplaintFormData({
      customerName: '',
      customerPhone: '',
      category: 'CCTV',
      serviceName: 'CCTV Camera Check-Up & Alignment',
      issueDescription: '',
      amount: 199,
      status: 'Open',
      urgency: 'Standard',
      technicianName: ''
    });
  };

  const handleDispatchTechnician = () => {
    if (!selectedComplaintForDispatch || !selectedTechForDispatch) return;
    updateComplaintStatus(selectedComplaintForDispatch.id, 'Assigned', selectedTechForDispatch);
    setSelectedComplaintForDispatch(null);
    setSelectedTechForDispatch('');
  };

  // Filtered and Sorted Services
  const filteredServices = useMemo(() => {
    const query = (localSearch || globalSearchQuery).toLowerCase().trim();
    const list = services.filter((s) => {
      const matchCat = selectedCategory === 'All' || s.category === selectedCategory;
      const matchUnit = selectedUnitType === 'All' || s.unitType === selectedUnitType;
      const matchStatus =
        selectedStatus === 'All' ||
        (selectedStatus === 'Active' && s.isActive) ||
        (selectedStatus === 'Inactive' && !s.isActive);

      const matchQuery =
        !query ||
        (s.serviceName ? s.serviceName.toLowerCase().includes(query) : false) ||
        (s.id ? s.id.toLowerCase().includes(query) : false) ||
        (s.serviceId && s.serviceId.toLowerCase().includes(query)) ||
        (s.category ? s.category.toLowerCase().includes(query) : false) ||
        (s.brand && s.brand.toLowerCase().includes(query)) ||
        (s.variant && s.variant.toLowerCase().includes(query)) ||
        (s.unitType ? s.unitType.toLowerCase().includes(query) : false) ||
        (s.description ? s.description.toLowerCase().includes(query) : false);

      return matchCat && matchUnit && matchStatus && matchQuery;
    });

    // Apply Catalog Readiness Filter (Missing Price, Missing Image, Missing Category/Variant, Inactive)
    const readinessFiltered = filterItems(list, readinessFilter, 'service');

    return readinessFiltered.sort((a, b) => {
      if (sortBy === 'name-asc') {
        return a.serviceName.localeCompare(b.serviceName);
      }
      if (sortBy === 'price-asc') {
        const priceA = a.finalCustomerPrice || a.finalPrice || a.pricePerUnit || a.servicePrice || 0;
        const priceB = b.finalCustomerPrice || b.finalPrice || b.pricePerUnit || b.servicePrice || 0;
        return priceA - priceB;
      }
      if (sortBy === 'price-desc') {
        const priceA = a.finalCustomerPrice || a.finalPrice || a.pricePerUnit || a.servicePrice || 0;
        const priceB = b.finalCustomerPrice || b.finalPrice || b.pricePerUnit || b.servicePrice || 0;
        return priceB - priceA;
      }
      // newest
      return (b.id || '').localeCompare(a.id || '');
    });
  }, [services, selectedCategory, selectedUnitType, selectedStatus, localSearch, globalSearchQuery, sortBy, readinessFilter, filterItems]);

  // Overall catalog stats
  const catalogStats = useMemo(() => {
    const total = services.length;
    const active = services.filter((s) => s.isActive).length;
    const openComplaints = serviceComplaints.filter((c) => c.status === 'Open' || c.status === 'Assigned').length;
    return { total, active, openComplaints };
  }, [services, serviceComplaints]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header & Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Services & Complaint Management</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              {catalogStats.total} Service Items
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Configure check-up & inspection charges, unit types (Per Camera, Per Lock, Per Motor), and customer app quantity billing.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={openAddServiceModal}
            id="btn-add-service"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-semibold rounded-xl shadow-sm shadow-blue-600/25 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add New Service
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* CRITICAL PRICING RULE BANNER (PROMINENT DISTINCTION FOR ADMIN TEAM)        */}
      {/* ========================================================================= */}
      <div className="p-4 bg-gradient-to-r from-amber-50 via-blue-50/60 to-indigo-50/50 rounded-2xl border border-amber-200/80 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-300 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-900 flex items-center gap-2">
              <span>IMPORTANT PRICING RULE — CHECK-UP & SERVICE CHARGES ONLY</span>
              <span className="px-2 py-0.5 rounded bg-amber-200/70 text-amber-900 text-[10px] font-extrabold uppercase tracking-wider">
                Non-Material Rate
              </span>
            </h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed max-w-4xl">
              These prices represent <strong className="text-slate-900 font-semibold">ONLY the technician check-up, diagnostic inspection, and labor service charges</strong>. They do <span className="underline font-semibold text-amber-900">NOT include</span> product cost, material cost, spare replacement parts, or extra wiring/hardware.
            </p>
          </div>
        </div>

        <div className="px-3.5 py-2 rounded-xl bg-white/90 border border-amber-200 shadow-2xs shrink-0 text-left md:text-right">
          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Example Unit Calculation</div>
          <div className="text-xs font-bold text-slate-800 mt-0.5">
            HD Camera: <span className="text-blue-600">₹199</span> / Camera
          </div>
          <div className="text-[11px] text-slate-500 font-mono">
            4 Cameras × ₹199 = <strong className="text-emerald-700">₹796</strong>
          </div>
        </div>
      </div>

      {/* Sub-Tabs: Service Price Management vs Inspection Tickets */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('catalog')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'catalog'
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>Service Price Catalog</span>
          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${activeTab === 'catalog' ? 'bg-blue-500/40 text-white' : 'bg-slate-200 text-slate-700'}`}>
            {services.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('tickets')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'tickets'
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <AlertCircle className="w-4 h-4" />
          <span>Customer Complaint Tickets</span>
          {catalogStats.openComplaints > 0 && (
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${activeTab === 'tickets' ? 'bg-amber-400 text-slate-950' : 'bg-amber-100 text-amber-800'}`}>
              {catalogStats.openComplaints} Pending
            </span>
          )}
        </button>
      </div>

      {activeTab === 'catalog' && (
        <>
          {/* Production Launch Catalog Readiness Audit */}
          <CatalogReadinessAudit
            stats={serviceStats}
            currentFilter={readinessFilter}
            onFilterChange={setReadinessFilter}
            title="Services Catalog Launch Readiness"
            subtitle="Live audit of technician labour rates, GST rates, service illustrations, and scope descriptions"
            onQuickFixPrice={(audit) => {
              const s = services.find((srv) => srv.id === audit.id);
              if (s) setQuickPriceService(s);
            }}
            onQuickFixImage={(audit) => {
              const s = services.find((srv) => srv.id === audit.id);
              if (s) setQuickImageService(s);
            }}
            flaggedItems={flaggedServices}
          />

          {/* Main 5 Service Categories Navigation Bar */}
          <div className="bg-white p-2 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
              <button
                onClick={() => setSelectedCategory('All')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  selectedCategory === 'All'
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>All Categories</span>
                <span
                  className={`ml-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                    selectedCategory === 'All' ? 'bg-blue-500/40 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {services.length}
                </span>
              </button>

              {EXACT_SERVICE_CATEGORIES.map((category) => {
                const Icon = CATEGORY_ICONS[category];
                const count = services.filter((s) => s.category === category).length;
                const isSelected = selectedCategory === category;

                return (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{category}</span>
                    <span
                      className={`ml-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                        isSelected ? 'bg-blue-500/40 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter Controls & Search Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="w-full lg:w-96 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search services by ID, title, unit type, category..."
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-900 transition-all placeholder:text-slate-400"
              />
              {localSearch && (
                <button
                  onClick={() => setLocalSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filters Group */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Unit Type Filter */}
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
                <span className="text-[11px] text-slate-500 font-medium whitespace-nowrap">Unit Type:</span>
                <select
                  value={selectedUnitType}
                  onChange={(e) => setSelectedUnitType(e.target.value)}
                  className="text-xs font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="All">All Units</option>
                  {POPULAR_UNIT_TYPES.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
                <span className="text-[11px] text-slate-500 font-medium whitespace-nowrap">Status:</span>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="text-xs font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="All">All Status</option>
                  <option value="Active">Active Only</option>
                  <option value="Inactive">Inactive Only</option>
                </select>
              </div>

              {/* Sort By */}
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="text-xs font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="newest">Default Order</option>
                  <option value="name-asc">Service Name (A-Z)</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* PROFESSIONAL SERVICE ITEMS MANAGEMENT TABLE                               */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50/90 text-slate-500 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3.5">Service ID</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Service Name & Scope</th>
                    <th className="px-4 py-3.5">Unit Type</th>
                    <th className="px-4 py-3.5">Price Per Unit</th>
                    <th className="px-4 py-3.5">GST %</th>
                    <th className="px-4 py-3.5">Final Price</th>
                    <th className="px-4 py-3.5 text-center">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredServices.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-16 text-center text-slate-400">
                        <Wrench className="w-10 h-10 mx-auto mb-2 text-slate-300 stroke-1" />
                        <p className="text-sm font-semibold text-slate-700">No service items found</p>
                        <p className="text-xs text-slate-400 mt-0.5">Try adjusting your filters or search keywords.</p>
                        <button
                          onClick={openAddServiceModal}
                          className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add New Service
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filteredServices.map((service) => {
                      const basePrice = service.pricePerUnit || service.servicePrice || 0;
                      const gstPercent = service.gstPercent || service.gstRate || 18;
                      const gstAmount = Math.round((basePrice * gstPercent) / 100);
                      const finalPrice = service.finalPrice || basePrice + gstAmount;

                      return (
                        <tr key={service.id} className="hover:bg-slate-50/80 transition-colors group">
                          {/* Service ID */}
                          <td className="px-4 py-4 whitespace-nowrap">
                            <span className="font-mono text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded-md border border-slate-200">
                              {service.id}
                            </span>
                          </td>

                          {/* Category */}
                          <td className="px-4 py-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                              {service.category}
                            </span>
                          </td>

                          {/* Service Name & Scope & Illustration */}
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3.5">
                              {/* Cloud Photo Thumbnail with Quick Replace Trigger */}
                              <div
                                onClick={() => setQuickImageService(service)}
                                className="relative w-12 h-12 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0 group-hover:border-blue-400 transition-colors cursor-pointer group/img shadow-2xs"
                                title="Click to replace service photo"
                              >
                                {service.imageUrl && !isItemMissingImage(service) ? (
                                  <img
                                    src={service.imageUrl}
                                    alt={service.serviceName}
                                    className="w-full h-full object-cover"
                                    loading="lazy"
                                  />
                                ) : (
                                  <div className="w-full h-full flex flex-col items-center justify-center text-amber-600 bg-amber-50">
                                    <ImageIcon className="w-4 h-4 opacity-70" />
                                    <span className="text-[7.5px] font-bold mt-0.5">No Photo</span>
                                  </div>
                                )}
                                <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover/img:opacity-100 flex items-center justify-center text-white transition-opacity">
                                  <Camera className="w-4 h-4" />
                                </div>
                              </div>

                              <div className="max-w-md">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <div
                                    className="font-bold text-slate-900 hover:text-blue-600 cursor-pointer text-xs"
                                    onClick={() => setViewingService(service)}
                                  >
                                    {service.serviceName}
                                  </div>
                                  {service.variant && service.variant !== 'Standard Service' && (
                                    <span className="px-1.5 py-0.2 rounded text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                                      {service.variant}
                                    </span>
                                  )}
                                </div>

                                <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1" title={service.description}>
                                  {service.description}
                                </p>

                                <div className="flex items-center gap-2 flex-wrap mt-1">
                                  {service.estimatedDuration && (
                                    <div className="flex items-center gap-1 text-[10px] text-slate-400">
                                      <Clock className="w-3 h-3 text-slate-400" />
                                      <span>Estimated: {service.estimatedDuration}</span>
                                    </div>
                                  )}

                                  {/* Audit Warning Badges */}
                                  {isItemMissingPrice(service) && (
                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                      <AlertTriangle className="w-2.5 h-2.5 text-rose-500" />
                                      ₹0 Price Unset
                                    </span>
                                  )}
                                  {isItemMissingImage(service) && (
                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                      <ImageIcon className="w-2.5 h-2.5 text-amber-500" />
                                      No Image
                                    </span>
                                  )}
                                  {isItemMissingCategoryOrVariant(service) && (
                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                      <Tag className="w-2.5 h-2.5 text-purple-500" />
                                      Unassigned Cat
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Unit Type */}
                          <td className="px-4 py-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              <Tag className="w-3 h-3 text-indigo-500" />
                              {service.unitType || 'Per Visit'}
                            </span>
                          </td>

                          {/* Price Per Unit */}
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="font-bold text-slate-900 text-xs">
                              ₹{basePrice.toLocaleString('en-IN')}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              Check-up base
                            </div>
                          </td>

                          {/* GST % */}
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                              <span>{gstPercent}%</span>
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              +₹{gstAmount.toLocaleString('en-IN')}
                            </div>
                          </td>

                          {/* Final Price */}
                          <td className="px-4 py-4 whitespace-nowrap">
                            <div className="font-bold text-blue-700 text-sm">
                              ₹{finalPrice.toLocaleString('en-IN')}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              /{service.unitType?.replace(/^Per\s+/, '') || 'Unit'}
                            </div>
                          </td>

                          {/* Status Toggle */}
                          <td className="px-4 py-4 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => toggleServiceActive(service.id)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                                service.isActive
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 shadow-2xs'
                                  : 'bg-slate-100 text-slate-600 border border-slate-300 hover:bg-slate-200'
                              }`}
                              title={`Click to ${service.isActive ? 'Deactivate' : 'Activate'}`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  service.isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                                }`}
                              />
                              {service.isActive ? 'Active' : 'Inactive'}
                            </button>
                          </td>

                          {/* Actions */}
                          <td className="px-5 py-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={() => setQuickPriceService(service)}
                                className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                                title="Quick Price & GST Update"
                              >
                                <DollarSign className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setQuickImageService(service)}
                                className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                title="Quick Replace Service Photo"
                              >
                                <Camera className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setViewingService(service)}
                                className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                title="View Details & Quantity Simulation"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => openEditServiceModal(service)}
                                className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                                title="Edit Service Item"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setDeleteConfirmId(service.id)}
                                className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="Delete Service"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ========================================================================= */}
      {/* TICKET / COMPLAINT DISPATCH WORKSPACE (OPTIONAL WORKFLOW VIEW)            */}
      {/* ========================================================================= */}
      {activeTab === 'tickets' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Customer Diagnostics & Complaint Tickets</h2>
              <p className="text-xs text-slate-500">
                Manage incoming customer complaint inspections, technician assignments, and diagnosis logs.
              </p>
            </div>
            <button
              onClick={() => setIsLogComplaintModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Customer Ticket
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Ticket ID</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Issue Scope</th>
                    <th className="px-4 py-3">Inspection Charge</th>
                    <th className="px-4 py-3">Technician</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {serviceComplaints.map((ticket) => (
                    <tr key={ticket.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3.5 font-mono text-[11px] font-bold text-slate-800">
                        {ticket.id}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">{ticket.customerName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{ticket.customerPhone}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                          {ticket.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 max-w-xs">
                        <div className="font-semibold text-slate-800">{ticket.serviceName}</div>
                        <p className="text-[11px] text-slate-500 truncate">{ticket.issueDescription}</p>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-900">
                        ₹{Number(ticket.amount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3.5">
                        {ticket.technicianName ? (
                          <span className="font-medium text-slate-800">{ticket.technicianName}</span>
                        ) : (
                          <span className="text-[11px] text-amber-600 font-medium bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            ticket.status === 'Resolved'
                              ? 'success'
                              : ticket.status === 'In Progress'
                              ? 'info'
                              : ticket.status === 'Assigned'
                              ? 'primary'
                              : 'warning'
                          }
                        >
                          {ticket.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {ticket.status === 'Open' && (
                            <button
                              onClick={() => {
                                setSelectedComplaintForDispatch(ticket);
                                setSelectedTechForDispatch(technicians[0]?.name || '');
                              }}
                              className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              Dispatch Tech
                            </button>
                          )}
                          {ticket.status === 'Assigned' && (
                            <button
                              onClick={() => updateComplaintStatus(ticket.id, 'In Progress')}
                              className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              Start Job
                            </button>
                          )}
                          {ticket.status === 'In Progress' && (
                            <button
                              onClick={() => updateComplaintStatus(ticket.id, 'Resolved')}
                              className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              Resolve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ADD / EDIT SERVICE MODAL (CLEAN FORM + REAL-TIME UNIT CALCULATION ENGINE)  */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isAddServiceModalOpen || editingService !== null}
        onClose={() => {
          setIsAddServiceModalOpen(false);
          setEditingService(null);
          resetServiceForm();
        }}
        title={editingService ? `Edit Service (${editingService.id})` : 'Add New Service & Complaint Item'}
        subtitle="Define service title, unit type, check-up pricing, GST slab, and inspection scope."
        maxWidth="2xl"
      >
        <form onSubmit={handleServiceSubmit} className="space-y-5">
          {/* Important Pricing Rule Box */}
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-900">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p>
              <strong>Pricing Rule:</strong> This price applies <em>strictly</em> to the technician check-up & inspection labor charge per selected unit. Replacement hardware and materials are billed separately if needed.
            </p>
          </div>

          {/* Section 1: Category & Name */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={serviceFormData.category}
                onChange={(e) => setServiceFormData({ ...serviceFormData, category: e.target.value as ProductCategory })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white font-semibold text-slate-800"
              >
                {EXACT_SERVICE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Unit Type <span className="text-rose-500">*</span>
              </label>
              <select
                value={serviceFormData.unitType}
                onChange={(e) => setServiceFormData({ ...serviceFormData, unitType: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white font-semibold text-indigo-900"
              >
                {POPULAR_UNIT_TYPES.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Service Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={serviceFormData.serviceName}
                onChange={(e) => setServiceFormData({ ...serviceFormData, serviceName: e.target.value })}
                placeholder="e.g. CCTV Camera Check-Up & Alignment"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-semibold text-slate-900"
              />
            </div>
          </div>

          {/* Section 2: Pricing & GST Calculation */}
          <div className="pt-2 border-t border-slate-100 space-y-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Check-Up Rate & GST Configuration
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Service Price / Price Per Unit (INR) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">₹</span>
                  <input
                    type="number"
                    min="1"
                    required
                    value={serviceFormData.pricePerUnit || ''}
                    onChange={(e) => setServiceFormData({ ...serviceFormData, pricePerUnit: Number(e.target.value) })}
                    placeholder="e.g. 199"
                    className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-bold text-slate-900"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Base rate applied per {serviceFormData.unitType?.replace(/^Per\s+/, '') || 'Unit'}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  GST Rate (%) <span className="text-rose-500">*</span>
                </label>
                <select
                  value={serviceFormData.gstPercent}
                  onChange={(e) => setServiceFormData({ ...serviceFormData, gstPercent: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white font-medium text-slate-800"
                >
                  <option value={18}>18% (Standard Service GST)</option>
                  <option value={12}>12% (Telecom / Network Check)</option>
                  <option value={5}>5% (Basic Maintenance)</option>
                  <option value={0}>0% (Exempt)</option>
                </select>
              </div>
            </div>

            {/* Live Real-time Final Price Pill */}
            <div className="p-3 bg-gradient-to-r from-blue-50 to-indigo-50/50 rounded-xl border border-blue-100 flex items-center justify-between">
              <div className="text-xs">
                <span className="text-slate-600">Calculated Final Single-Unit Price: </span>
                <span className="text-blue-900 font-semibold">
                  Base (₹{serviceFormData.pricePerUnit}) + {serviceFormData.gstPercent}% GST (₹{formGstAmount})
                </span>
              </div>
              <div className="text-sm font-extrabold text-blue-700">
                ₹{formFinalPrice.toLocaleString('en-IN')} <span className="text-[10px] font-normal text-slate-500">/{serviceFormData.unitType?.replace(/^Per\s+/, '') || 'Unit'}</span>
              </div>
            </div>
          </div>

          {/* Section 3: Customer App Quantity Simulator */}
          <div className="p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Calculator className="w-3.5 h-3.5 text-blue-600" />
                <span>Customer Booking Quantity Simulator</span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">Customer App Formula</span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-600">If Customer selects:</span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 4, 8].map((qty) => (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => setSimulationQty(qty)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      simulationQty === qty
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {qty} {serviceFormData.unitType?.replace(/^Per\s+/, '') || 'Units'}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-2.5 bg-white rounded-xl border border-slate-200/80 text-xs font-mono flex items-center justify-between text-slate-700">
              <div>
                ₹{serviceFormData.pricePerUnit} × {simulationQty} {serviceFormData.unitType?.replace(/^Per\s+/, '')} = <strong className="text-slate-900">₹{simSubtotal}</strong> (+ {serviceFormData.gstPercent}% GST ₹{simGst})
              </div>
              <div className="font-bold text-blue-700">
                Total: ₹{simTotal.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          {/* Section 4: Scope Description & Estimated Duration */}
          <div className="space-y-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Estimated Service Duration
              </label>
              <input
                type="text"
                value={serviceFormData.estimatedDuration}
                onChange={(e) => setServiceFormData({ ...serviceFormData, estimatedDuration: e.target.value })}
                placeholder="e.g. 20 - 30 mins / camera"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Description / Diagnosis Scope <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={serviceFormData.description}
                onChange={(e) => setServiceFormData({ ...serviceFormData, description: e.target.value })}
                placeholder="Detail the technician inspection tasks (e.g. Lens cleaning, focal angle alignment, BNC cable test, live streaming verification)..."
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 leading-relaxed text-slate-800"
              />
            </div>
          </div>

          {/* Section 5: Active Status */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-slate-800">Active Status</div>
              <div className="text-[11px] text-slate-500">Enable this service item in the customer mobile app catalog</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={serviceFormData.isActive}
                onChange={(e) => setServiceFormData({ ...serviceFormData, isActive: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
            </label>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setIsAddServiceModalOpen(false);
                setEditingService(null);
                resetServiceForm();
              }}
              className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs"
            >
              {editingService ? 'Save Service Changes' : 'Create Service Item'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* VIEW SERVICE DETAILS MODAL (WITH COMPLETE PRICE BREAKDOWN & SIMULATION)    */}
      {/* ========================================================================= */}
      {viewingService && (
        <Modal
          isOpen={true}
          onClose={() => setViewingService(null)}
          title={viewingService.serviceName}
          subtitle={`Service Code: ${viewingService.id} • ${viewingService.category}`}
          maxWidth="2xl"
        >
          <div className="space-y-5">
            {/* Category & Status Bar */}
            <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  {viewingService.category}
                </span>
                <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Unit: {viewingService.unitType}
                </span>
              </div>
              <Badge variant={viewingService.isActive ? 'success' : 'neutral'}>
                {viewingService.isActive ? 'Active on Customer App' : 'Inactive'}
              </Badge>
            </div>

            {/* Pricing Breakdown Cards */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 bg-white rounded-xl border border-slate-200 text-center">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Price Per Unit</div>
                <div className="text-base font-extrabold text-slate-900 mt-1">
                  ₹{(viewingService.pricePerUnit || viewingService.servicePrice || 0).toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Base Check-up</div>
              </div>

              <div className="p-3.5 bg-white rounded-xl border border-slate-200 text-center">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">GST Slab</div>
                <div className="text-base font-extrabold text-slate-900 mt-1">
                  {viewingService.gstPercent || viewingService.gstRate || 18}%
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  +₹{Math.round(((viewingService.pricePerUnit || viewingService.servicePrice || 0) * (viewingService.gstPercent || viewingService.gstRate || 18)) / 100)} Tax
                </div>
              </div>

              <div className="p-3.5 bg-blue-50 rounded-xl border border-blue-200 text-center">
                <div className="text-[10px] font-bold text-blue-800 uppercase tracking-wider">Final Rate</div>
                <div className="text-base font-extrabold text-blue-700 mt-1">
                  ₹{(viewingService.finalPrice || Math.round((viewingService.pricePerUnit || viewingService.servicePrice || 0) * 1.18)).toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] text-blue-600 mt-0.5">
                  /{viewingService.unitType?.replace(/^Per\s+/, '') || 'Unit'}
                </div>
              </div>
            </div>

            {/* Customer Booking Quantity Formula Sandbox */}
            <div className="p-4 bg-slate-50/90 rounded-2xl border border-slate-200 space-y-3">
              <div className="text-xs font-bold text-slate-800 flex items-center justify-between">
                <span>Customer Multi-Quantity Calculation Example</span>
                <span className="text-[11px] font-mono text-blue-600">Unit: {viewingService.unitType}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[1, 2, 4, 8].map((qty) => {
                  const base = viewingService.pricePerUnit || viewingService.servicePrice || 0;
                  const total = base * qty;
                  const gst = Math.round((total * (viewingService.gstPercent || 18)) / 100);
                  const net = total + gst;

                  return (
                    <div key={qty} className="p-2.5 bg-white rounded-xl border border-slate-200/80 text-center">
                      <div className="text-[11px] font-bold text-slate-700">{qty} {viewingService.unitType?.replace(/^Per\s+/, '')}</div>
                      <div className="text-xs font-bold text-blue-700 mt-1">₹{net.toLocaleString('en-IN')}</div>
                      <div className="text-[9px] text-slate-400 mt-0.5">(₹{base}×{qty} + GST)</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Scope & Description */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-slate-800">Technician Diagnostic Scope</h4>
              <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
                {viewingService.description}
              </p>
            </div>

            {/* Important Rule Notice */}
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Service Charge Notice:</strong> This item covers technician check-up and diagnostics only. Consumables, cables, replacement sensors, and new equipment are not included and are billed upon customer confirmation.
              </span>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setViewingService(null)}
                className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const s = viewingService;
                  setViewingService(null);
                  openEditServiceModal(s);
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer shadow-xs"
              >
                Edit Service
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ========================================================================= */}
      {/* DISPATCH TECHNICIAN MODAL                                                 */}
      {/* ========================================================================= */}
      {selectedComplaintForDispatch && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedComplaintForDispatch(null)}
          title="Dispatch Diagnostic Technician"
          subtitle={`Assign certified field engineer to ticket ${selectedComplaintForDispatch.id}`}
          maxWidth="md"
        >
          <div className="space-y-4">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
              <div><strong>Customer:</strong> {selectedComplaintForDispatch.customerName} ({selectedComplaintForDispatch.customerPhone})</div>
              <div><strong>Service:</strong> {selectedComplaintForDispatch.serviceName}</div>
              <div><strong>Category:</strong> {selectedComplaintForDispatch.category}</div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Select Technician
              </label>
              <select
                value={selectedTechForDispatch}
                onChange={(e) => setSelectedTechForDispatch(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white font-semibold text-slate-800"
              >
                {technicians.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name} • {t.specialization} ({t.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setSelectedComplaintForDispatch(null)}
                className="px-3.5 py-1.5 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleDispatchTechnician}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                Confirm Dispatch
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ========================================================================= */}
      {/* LOG MANUAL CUSTOMER TICKET MODAL                                          */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isLogComplaintModalOpen}
        onClose={() => setIsLogComplaintModalOpen(false)}
        title="Log Customer Diagnostic Ticket"
        subtitle="Create a technician inspection request directly from admin desk"
        maxWidth="lg"
      >
        <form onSubmit={handleLogComplaintSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Customer Name *</label>
              <input
                type="text"
                required
                value={complaintFormData.customerName}
                onChange={(e) => setComplaintFormData({ ...complaintFormData, customerName: e.target.value })}
                placeholder="e.g. Vikramaditya Sharma"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number *</label>
              <input
                type="tel"
                required
                value={complaintFormData.customerPhone}
                onChange={(e) => setComplaintFormData({ ...complaintFormData, customerPhone: e.target.value })}
                placeholder="e.g. +91 98234 11029"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
              <select
                value={complaintFormData.category}
                onChange={(e) => setComplaintFormData({ ...complaintFormData, category: e.target.value as ProductCategory })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
              >
                {EXACT_SERVICE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Urgency</label>
              <select
                value={complaintFormData.urgency}
                onChange={(e) => setComplaintFormData({ ...complaintFormData, urgency: e.target.value as any })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
              >
                <option value="Standard">Standard (Within 24 Hours)</option>
                <option value="Urgent">Urgent (Within 4 Hours)</option>
                <option value="Emergency">Emergency (Immediate)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Inspection Check-Up Service</label>
            <select
              value={complaintFormData.serviceName}
              onChange={(e) => {
                const s = services.find((srv) => srv.serviceName === e.target.value);
                setComplaintFormData({
                  ...complaintFormData,
                  serviceName: e.target.value,
                  amount: s ? (s.pricePerUnit ?? s.servicePrice ?? s.basePrice ?? 0) : 0
                });
              }}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
            >
              {services
                .filter((s) => s.category === complaintFormData.category)
                .map((srv) => (
                  <option key={srv.id} value={srv.serviceName}>
                    {srv.serviceName} (₹{srv.pricePerUnit || srv.servicePrice} /{srv.unitType})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Issue Description</label>
            <textarea
              rows={2}
              value={complaintFormData.issueDescription}
              onChange={(e) => setComplaintFormData({ ...complaintFormData, issueDescription: e.target.value })}
              placeholder="Describe customer symptom (e.g. 2 cameras offline, video distortion, remote app disconnect)..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsLogComplaintModalOpen(false)}
              className="px-3.5 py-1.5 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold cursor-pointer shadow-xs"
            >
              Log Ticket
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================================= */}
      {/* QUICK PRICE & GST ADJUSTMENT MODAL FOR SERVICES                           */}
      {/* ========================================================================= */}
      {quickPriceService && (
        <QuickPriceModal
          item={quickPriceService}
          onClose={() => setQuickPriceService(null)}
          onUpdatePrice={handleQuickPriceServiceUpdate}
          addToast={addToast}
        />
      )}

      {/* ========================================================================= */}
      {/* QUICK IMAGE REPLACE MODAL FOR SERVICES                                     */}
      {/* ========================================================================= */}
      {quickImageService && (
        <QuickImageReplaceModal
          item={quickImageService}
          itemType="service"
          onClose={() => setQuickImageService(null)}
          onSaveImage={async (id, file) => {
            await handleQuickImageServiceSave(id, file);
            setQuickImageService(null);
          }}
          addToast={addToast}
        />
      )}

      {/* ========================================================================= */}
      {/* DELETE SERVICE CONFIRMATION DIALOG                                        */}
      {/* ========================================================================= */}
      {deleteConfirmId && (
        <Modal
          isOpen={true}
          onClose={() => setDeleteConfirmId(null)}
          title="Remove Service Item"
          subtitle="Are you sure you want to delete this service from the portal catalog?"
          maxWidth="sm"
        >
          <div className="space-y-4">
            <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-xs text-rose-800">
              This action will remove the service item and unit calculation from the admin and customer app booking list.
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-3 py-1.5 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  deleteService(deleteConfirmId);
                  setDeleteConfirmId(null);
                }}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
