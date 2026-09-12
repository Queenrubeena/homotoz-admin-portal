import {
  Product,
  ServiceItem,
  Order,
  ServiceComplaintRequest,
  Customer,
  Payment,
  Technician,
  CompanySettings,
  AdminNotification
} from '../types';

export const INITIAL_PRODUCTS: Product[] = [];
export const INITIAL_SERVICES: ServiceItem[] = [];
export const INITIAL_CUSTOMERS: Customer[] = [];
export const INITIAL_TECHNICIANS: Technician[] = [
  {
    id: 'TECH-01',
    name: 'Arun Kumar',
    phone: '+91 98860 12345',
    email: 'arun.kumar@homotoz.com',
    specialization: ['CCTV', 'Home Security'],
    experienceYears: 5,
    assignedOrdersCount: 1,
    currentStatus: 'Assigned',
    isActive: true,
    rating: 4.9,
    completedJobsCount: 142,
    joiningDate: '2022-03-15',
    currentLocation: 'Koramangala, Bengaluru',
    serviceArea: 'South Bengaluru',
    photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
    availability: 'Full-Time'
  },
  {
    id: 'TECH-02',
    name: 'Vikram Singh',
    phone: '+91 97412 87654',
    email: 'vikram.singh@homotoz.com',
    specialization: ['Home Security', 'CCTV'],
    experienceYears: 4,
    assignedOrdersCount: 0,
    currentStatus: 'Available',
    isActive: true,
    rating: 4.8,
    completedJobsCount: 98,
    joiningDate: '2022-07-20',
    currentLocation: 'Indiranagar, Bengaluru',
    serviceArea: 'East Bengaluru',
    photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
    availability: 'Full-Time'
  },
  {
    id: 'TECH-03',
    name: 'Priya Deshmukh',
    phone: '+91 99001 54321',
    email: 'priya.d@homotoz.com',
    specialization: ['CCTV', 'Home Security'],
    experienceYears: 6,
    assignedOrdersCount: 0,
    currentStatus: 'Available',
    isActive: true,
    rating: 4.95,
    completedJobsCount: 210,
    joiningDate: '2021-11-01',
    currentLocation: 'Whitefield, Bengaluru',
    serviceArea: 'East Bengaluru',
    photoUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80',
    availability: 'Full-Time'
  },
  {
    id: 'TECH-04',
    name: 'Suresh Rao',
    phone: '+91 98450 76543',
    email: 'suresh.rao@homotoz.com',
    specialization: ['Automatic Boom Barrier', 'Gate Automation', 'CCTV'],
    experienceYears: 7,
    assignedOrdersCount: 0,
    currentStatus: 'Available',
    isActive: true,
    rating: 4.85,
    completedJobsCount: 175,
    joiningDate: '2021-05-10',
    currentLocation: 'Jayanagar, Bengaluru',
    serviceArea: 'South Bengaluru',
    photoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80',
    availability: 'Full-Time'
  }
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'ORD-8001',
    customerId: 'CUST-801',
    userId: 'CUST-801',
    customerName: 'Rajesh Sharma',
    customerPhone: '+91 98765 43210',
    customerEmail: 'rajesh.sharma@gmail.com',
    customerAddress: 'Villa 42, Palm Meadows, Whitefield, Bengaluru - 560066',
    serviceAddress: 'Villa 42, Palm Meadows, Whitefield, Bengaluru - 560066',
    category: 'CCTV',
    serviceName: 'Proteq 4-Channel HD Surveillance Package',
    items: [
      {
        name: '4-Camera HD Night Vision Kit & 1TB Surveillance Storage',
        quantity: 1,
        price: 18500
      },
      {
        name: 'Certified Professional Installation & Conduit Cabling',
        quantity: 1,
        price: 2500
      }
    ],
    itemSummary: 'Proteq 4-Camera HD Night Vision Kit with DVR & 1TB HDD',
    totalAmount: 21000,
    finalAmount: 21000,
    advancePaid: 5000,
    balanceAmount: 16000,
    cashReceived: 0,
    onlineReceived: 5000,
    totalReceived: 5000,
    remainingDue: 16000,
    bookingDate: new Date().toISOString().split('T')[0],
    preferredSlot: '10:00 AM - 01:00 PM',
    technicianId: 'TECH-01',
    technicianName: 'Arun Kumar',
    technicianPhone: '+91 98860 12345',
    technicianPhotoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
    technicianAssignedAt: new Date(Date.now() - 3600000).toISOString(),
    status: 'Technician Assigned',
    paymentStatus: 'Partially Paid',
    paymentMethod: 'UPI',
    notes: 'Please call before arrival. Gate entry pass required at security desk.',
    history: [
      {
        timestamp: new Date(Date.now() - 7200000).toISOString(),
        action: 'Booking created via Homotoz Android App',
        actor: 'Customer'
      },
      {
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        action: 'Assigned to certified technician Arun Kumar (TECH-01)',
        actor: 'Admin'
      }
    ]
  },
  {
    id: 'ORD-8002',
    customerId: 'CUST-802',
    userId: 'CUST-802',
    customerName: 'Ananya Verma',
    customerPhone: '+91 98450 11223',
    customerEmail: 'ananya.v@outlook.com',
    customerAddress: 'Flat 302, Green Glen Layout, Bellandur, Bengaluru - 560103',
    serviceAddress: 'Flat 302, Green Glen Layout, Bellandur, Bengaluru - 560103',
    category: 'Home Security',
    serviceName: 'Audio Door Phone & Electronic Strike Lock Installation',
    items: [
      {
        name: 'Single Floor Audio Door Phone Kit',
        quantity: 1,
        price: 3200
      },
      {
        name: 'Door Lock Installation & Wiring',
        quantity: 1,
        price: 1200
      }
    ],
    itemSummary: 'Yashicom Audio Door Phone Kit with Lock Wiring',
    totalAmount: 4400,
    finalAmount: 4400,
    advancePaid: 1000,
    balanceAmount: 3400,
    cashReceived: 0,
    onlineReceived: 1000,
    totalReceived: 1000,
    remainingDue: 3400,
    bookingDate: new Date().toISOString().split('T')[0],
    preferredSlot: '02:00 PM - 05:00 PM',
    status: 'Confirmed',
    paymentStatus: 'Partially Paid',
    paymentMethod: 'UPI',
    notes: 'Installation in master apartment front entrance.',
    history: [
      {
        timestamp: new Date(Date.now() - 1800000).toISOString(),
        action: 'Booking confirmed with ₹1,000 advance payment',
        actor: 'Customer'
      }
    ]
  }
];
export const INITIAL_SERVICE_COMPLAINTS: ServiceComplaintRequest[] = [];
export const INITIAL_PAYMENTS: Payment[] = [];
export const INITIAL_NOTIFICATIONS: AdminNotification[] = [];

export const INITIAL_SETTINGS: CompanySettings = {
  companyName: 'HOMOTOZ Smart Automation & Security Solutions',
  legalEntity: 'Homotoz Technologies Pvt. Ltd.',
  tagline: 'Securing Spaces, Automating Lives',
  phone: '+91 80 4999 8800',
  email: 'admin@homotoz.com',
  supportPhone: '+91 80 4999 8899',
  address: 'Level 4, Synergy Tech Park, Electronic City Phase 1',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560100',
  gstin: '29AAACH7890Q1ZB',
  defaultHardwareGst: 18,
  defaultServiceGst: 18,
  hsnCctv: '85258090',
  hsnGate: '84798999',
  sacService: '998719',
  bookingAdvancePercentage: 20,
  minAdvanceAmount: 1000,
  allowCashOnDelivery: true,
  cancellationRefundWindowHours: 4,
  adminName: 'Operations Lead',
  adminEmail: 'admin@homotoz.com',
  adminRole: 'Super Admin',
  smsNotifications: true,
  whatsappAlerts: true,
  emailInvoicing: true,
  autoAssignTechnicians: false
};
