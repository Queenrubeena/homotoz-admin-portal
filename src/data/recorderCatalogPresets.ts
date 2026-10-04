import { Product } from '../types';

export interface RecorderPresetDefinition {
  productId: string;
  name: string;
  brand: 'CP Plus' | 'Prama' | 'Hikvision';
  recorderType: 'DVR' | 'NVR';
  channels: '4CH' | '8CH' | '16CH' | '32CH';
  model: string;
  sku: string;
  variant: string;
  specifications: string;
  description: string;
  productCost: number;
  profitAmount: number;
  gstRate: number;
  unitType: string;
  imageUrl: string;
  active: boolean;
  legacyAliasIds?: string[];
}

// ==========================================
// 1. CANONICAL DVR CATALOG (Coaxial / HD Analog Recorders)
// ==========================================
export const CANONICAL_DVR_PRESETS: RecorderPresetDefinition[] = [
  // CP Plus DVRs
  {
    productId: 'cpplus-hd-dvr-4ch',
    name: 'CP Plus 4CH DVR',
    brand: 'CP Plus',
    recorderType: 'DVR',
    channels: '4CH',
    model: 'CP-UVR-0401E1-CS',
    sku: 'CP-UVR-0401E1-CS',
    variant: '4 Channel HD DVR',
    specifications: '4-Channel Video Recording, 1080p Lite / 720p Support, H.265+ Compression, 1 SATA Port up to 6TB, HDMI & VGA Output, Mobile App Live View',
    description: 'CP Plus 4-Channel Full HD Digital Video Recorder (CP-UVR-0401E1-CS) with H.265+ compression, 1080p real-time recording, HDMI & VGA output, and mobile app surveillance.',
    productCost: 2300,
    profitAmount: 650,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['cpplus-hd-dvr-4ch', 'cpplus-dvr-4ch']
  },
  {
    productId: 'cpplus-hd-dvr-8ch',
    name: 'CP Plus 8CH DVR',
    brand: 'CP Plus',
    recorderType: 'DVR',
    channels: '8CH',
    model: 'CP-UVR-0801E1-CS',
    sku: 'CP-UVR-0801E1-CS',
    variant: '8 Channel HD DVR',
    specifications: '8-Channel Video Recording, 1080p Lite Support, H.265+ Compression, 1 SATA Port up to 6TB, HDMI & VGA Simultaneous Output, Mobile App Live View',
    description: 'CP Plus 8-Channel High Definition Digital Video Recorder for medium commercial and residential setups.',
    productCost: 2900,
    profitAmount: 800,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['cpplus-hd-dvr-8ch', 'cpplus-dvr-8ch']
  },
  {
    productId: 'cpplus-hd-dvr-16ch',
    name: 'CP Plus 16CH DVR',
    brand: 'CP Plus',
    recorderType: 'DVR',
    channels: '16CH',
    model: 'CP-UVR-1601E1-CS',
    sku: 'CP-UVR-1601E1-CS',
    variant: '16 Channel HD DVR',
    specifications: '16-Channel Video Recording, 1080p Lite Support, H.265+ Compression, 2 SATA Ports up to 16TB, HDMI & VGA Output, Mobile App Live View',
    description: 'CP Plus 16-Channel Commercial Video Recorder for enterprise, offices, and multi-camera installations.',
    productCost: 5200,
    profitAmount: 1400,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['cpplus-hd-dvr-16ch', 'cpplus-dvr-16ch']
  },

  // Prama DVRs
  {
    productId: 'proteq-hd-dvr-4ch',
    name: 'Prama DVR 4 Channel',
    brand: 'Prama',
    recorderType: 'DVR',
    channels: '4CH',
    model: 'PRA-DVR-04CH-5M',
    sku: 'PRA-DVR-04CH-5M',
    variant: '4 Channel HD DVR',
    specifications: '4-Channel HD Video Recording, H.265+ Compression, 5MP Resolution Support, HDMI/VGA Output, Mobile App Live Streaming',
    description: 'Prama 4-Channel High-Definition Digital Video Recorder with real-time remote monitoring and smart motion alert support.',
    productCost: 4000,
    profitAmount: 680,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['proteq-hd-dvr-4ch', 'prama-hd-dvr-4ch', 'prama-dvr-4ch']
  },
  {
    productId: 'proteq-hd-dvr-8ch',
    name: 'Prama DVR 8 Channel',
    brand: 'Prama',
    recorderType: 'DVR',
    channels: '8CH',
    model: 'PRA-DVR-08CH-5M',
    sku: 'PRA-DVR-08CH-5M',
    variant: '8 Channel HD DVR',
    specifications: '8-Channel HD Video Recording, H.265+ Pro Encoding, Audio over Coax Support, Cloud P2P App Sync, 1 SATA up to 8TB',
    description: 'Prama 8-Channel Surveillance DVR engineered for medium homes, retail shops, and commercial offices.',
    productCost: 4500,
    profitAmount: 765,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['proteq-hd-dvr-8ch', 'prama-hd-dvr-8ch', 'prama-dvr-8ch']
  },
  {
    productId: 'proteq-hd-dvr-16ch',
    name: 'Prama DVR 16 Channel',
    brand: 'Prama',
    recorderType: 'DVR',
    channels: '16CH',
    model: 'PRA-DVR-16CH-5M',
    sku: 'PRA-DVR-16CH-5M',
    variant: '16 Channel HD DVR',
    specifications: '16-Channel Video Recording, 2 SATA Port Support (up to 16TB), Smart AI Motion Detection, Multi-screen Live Display',
    description: 'Prama 16-Channel Commercial Video Recorder for warehouses, educational campuses, and industrial sites.',
    productCost: 7500,
    profitAmount: 1275,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['proteq-hd-dvr-16ch', 'prama-hd-dvr-16ch', 'prama-dvr-16ch']
  },

  // Hikvision DVRs
  {
    productId: 'hikvision-hd-dvr-4ch',
    name: 'Hikvision 4CH DVR',
    brand: 'Hikvision',
    recorderType: 'DVR',
    channels: '4CH',
    model: 'DS-7204HGHI-M1',
    sku: 'DS-7204HGHI-M1',
    variant: '4 Channel HD DVR',
    specifications: '4-Channel Video Recording, 1080p Lite @ 15fps, H.265 Pro+ Compression, 1 SATA Interface up to 4TB, HDMI & VGA Output, Hik-Connect Cloud P2P',
    description: 'Hikvision Turbo HD 4-Channel DVR (DS-7204HGHI-M1) with H.265 Pro+ compression, motion detection 2.0, HDMI/VGA output, and Hik-Connect mobile app live view.',
    productCost: 2300,
    profitAmount: 650,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['hikvision-hd-dvr-4ch', 'hikvision-dvr-4ch']
  },
  {
    productId: 'hikvision-hd-dvr-8ch',
    name: 'Hikvision 8CH DVR',
    brand: 'Hikvision',
    recorderType: 'DVR',
    channels: '8CH',
    model: 'DS-7208HGHI-M1',
    sku: 'DS-7208HGHI-M1',
    variant: '8 Channel HD DVR',
    specifications: '8-Channel Video Recording, 1080p Lite Support, H.265 Pro+ Compression, 1 SATA Interface up to 4TB, HDMI/VGA Simultaneous Output, Audio via Coax',
    description: 'Hikvision Turbo HD 8-Channel DVR (DS-7208HGHI-M1) with H.265 Pro+ compression, smart search, audio over coaxial cable, and Hik-Connect remote monitoring.',
    productCost: 3200,
    profitAmount: 900,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['hikvision-hd-dvr-8ch', 'hikvision-dvr-8ch']
  },
  {
    productId: 'hikvision-hd-dvr-16ch',
    name: 'Hikvision 16CH DVR',
    brand: 'Hikvision',
    recorderType: 'DVR',
    channels: '16CH',
    model: 'DS-7216HGHI-M1',
    sku: 'DS-7216HGHI-M1',
    variant: '16 Channel HD DVR',
    specifications: '16-Channel Video Recording, 1080p Lite @ 15fps, H.265 Pro+ Compression, 1 SATA Interface up to 10TB, Full HD HDMI & VGA Output, Hik-Connect App Sync',
    description: 'Hikvision Turbo HD 16-Channel DVR (DS-7216HGHI-M1) with high-efficiency H.265 Pro+ encoding, 16-ch synchronous playback, and multi-user remote access.',
    productCost: 5800,
    profitAmount: 1500,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['hikvision-hd-dvr-16ch', 'hikvision-dvr-16ch']
  }
];

// ==========================================
// 2. CANONICAL NVR CATALOG (Network / IP Recorders)
// ==========================================
export const CANONICAL_NVR_PRESETS: RecorderPresetDefinition[] = [
  // CP Plus NVRs
  {
    productId: 'cpplus-nvr-4ch',
    name: 'CP Plus 4CH NVR',
    brand: 'CP Plus',
    recorderType: 'NVR',
    channels: '4CH',
    model: 'CP-NVR-0401E1-P4',
    sku: 'CP-NVR-0401E1-P4',
    variant: '4 Channel Network Video Recorder',
    specifications: '4-Channel IP Video Input, Up to 4K Ultra HD Display, Built-in 4-Port PoE Switch, H.265+ Compression, 1 SATA up to 8TB, Mobile App Surveillance',
    description: 'CP Plus 4-Channel 4K Network Video Recorder (PoE NVR) with plug-and-play IP camera connectivity and smart cloud remote viewing.',
    productCost: 3500,
    profitAmount: 900,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['cpplus-nvr-4ch', 'cpplus-ip-nvr-4ch']
  },
  {
    productId: 'cpplus-nvr-8ch',
    name: 'CP Plus 8CH NVR',
    brand: 'CP Plus',
    recorderType: 'NVR',
    channels: '8CH',
    model: 'CP-NVR-0801E1-P8',
    sku: 'CP-NVR-0801E1-P8',
    variant: '8 Channel Network Video Recorder',
    specifications: '8-Channel IP Video Input, 4K UHD Recording, Built-in 8-Port PoE Switch, Smart AI Human & Vehicle Motion Search, 1 SATA up to 10TB',
    description: 'CP Plus 8-Channel Commercial 4K PoE NVR for seamless network camera installation and intelligent alert processing.',
    productCost: 4800,
    profitAmount: 1200,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['cpplus-nvr-8ch', 'cpplus-ip-nvr-8ch']
  },
  {
    productId: 'cpplus-nvr-16ch',
    name: 'CP Plus 16CH NVR',
    brand: 'CP Plus',
    recorderType: 'NVR',
    channels: '16CH',
    model: 'CP-NVR-1602E1-P16',
    sku: 'CP-NVR-1602E1-P16',
    variant: '16 Channel Network Video Recorder',
    specifications: '16-Channel 4K IP Camera Input, 16-Port Integrated PoE, Dual SATA Interfaces up to 20TB, H.265+ Compression, Gigabit LAN',
    description: 'CP Plus 16-Channel Enterprise PoE Network Video Recorder for commercial offices, warehouses, and factories.',
    productCost: 8500,
    profitAmount: 2000,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['cpplus-nvr-16ch', 'cpplus-ip-nvr-16ch']
  },

  // Prama NVRs
  {
    productId: 'prama-nvr-4ch',
    name: 'Prama 4CH NVR',
    brand: 'Prama',
    recorderType: 'NVR',
    channels: '4CH',
    model: 'PRA-NVR-04CH-4P',
    sku: 'PRA-NVR-04CH-4P',
    variant: '4 Channel Network Video Recorder',
    specifications: '4-Channel IP Video Recording, 4K HDMI Output, 4 Independent PoE Ports, H.265+ Pro Encoding, Cloud P2P Streaming',
    description: 'Prama 4-Channel PoE Network Video Recorder with true Ultra-HD recording and instant mobile camera pairing.',
    productCost: 4200,
    profitAmount: 950,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['prama-nvr-4ch', 'prama-ip-nvr-4ch']
  },
  {
    productId: 'prama-nvr-8ch',
    name: 'Prama 8CH NVR',
    brand: 'Prama',
    recorderType: 'NVR',
    channels: '8CH',
    model: 'PRA-NVR-08CH-8P',
    sku: 'PRA-NVR-08CH-8P',
    variant: '8 Channel Network Video Recorder',
    specifications: '8-Channel Ultra HD IP Recording, 8 PoE Network Interfaces, 1 SATA up to 10TB, Motion Detection 2.0, Remote Audio Monitoring',
    description: 'Prama 8-Channel High Performance PoE Network Video Recorder engineered for residences and enterprise locations.',
    productCost: 5600,
    profitAmount: 1350,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['prama-nvr-8ch', 'prama-ip-nvr-8ch']
  },
  {
    productId: 'prama-nvr-16ch',
    name: 'Prama 16CH NVR',
    brand: 'Prama',
    recorderType: 'NVR',
    channels: '16CH',
    model: 'PRA-NVR-16CH-16P',
    sku: 'PRA-NVR-16CH-16P',
    variant: '16 Channel Network Video Recorder',
    specifications: '16-Channel 4K PoE NVR, 2 SATA Slots up to 16TB, 160 Mbps Incoming Bandwidth, H.265+ Compression, Smart Analytics',
    description: 'Prama 16-Channel Enterprise Network Video Recorder for large commercial campuses, industrial parks, and multi-story sites.',
    productCost: 9200,
    profitAmount: 2100,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['prama-nvr-16ch', 'prama-ip-nvr-16ch']
  },

  // Hikvision NVRs
  {
    productId: 'hikvision-nvr-4ch',
    name: 'Hikvision 4CH NVR',
    brand: 'Hikvision',
    recorderType: 'NVR',
    channels: '4CH',
    model: 'DS-7604NI-Q1/4P',
    sku: 'DS-7604NI-Q1/4P',
    variant: '4 Channel Network Video Recorder',
    specifications: '4-Channel 4K IP Video Input, 4 Independent PoE Ports, H.265+ Compression, 1 SATA Interface up to 8TB, Hik-Connect App Sync',
    description: 'Hikvision 4-Channel 4K PoE Network Video Recorder (DS-7604NI-Q1/4P) with ultra-fast plug-and-play IP camera recognition.',
    productCost: 4500,
    profitAmount: 1100,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['hikvision-nvr-4ch', 'hikvision-ip-nvr-4ch']
  },
  {
    productId: 'hikvision-nvr-8ch',
    name: 'Hikvision 8CH NVR',
    brand: 'Hikvision',
    recorderType: 'NVR',
    channels: '8CH',
    model: 'DS-7608NI-Q1/8P',
    sku: 'DS-7608NI-Q1/8P',
    variant: '8 Channel Network Video Recorder',
    specifications: '8-Channel 4K IP Camera Input, 8 Built-in PoE Ports, 80 Mbps Incoming Bandwidth, 1 SATA up to 8TB, Smart Search & Playback',
    description: 'Hikvision 8-Channel 4K Embedded PoE Network Video Recorder (DS-7608NI-Q1/8P) with smart event triggers and real-time remote streaming.',
    productCost: 6200,
    profitAmount: 1450,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['hikvision-nvr-8ch', 'hikvision-ip-nvr-8ch']
  },
  {
    productId: 'hikvision-nvr-16ch',
    name: 'Hikvision 16CH NVR',
    brand: 'Hikvision',
    recorderType: 'NVR',
    channels: '16CH',
    model: 'DS-7616NI-Q2/16P',
    sku: 'DS-7616NI-Q2/16P',
    variant: '16 Channel Network Video Recorder',
    specifications: '16-Channel 4K IP Camera Inputs, 16 Independent PoE Ports, Dual SATA Slots up to 16TB, 160 Mbps Bandwidth, AcuSense AI Compatibility',
    description: 'Hikvision 16-Channel Enterprise PoE NVR (DS-7616NI-Q2/16P) delivering ultra-high resolution recording and enterprise stability.',
    productCost: 10500,
    profitAmount: 2300,
    gstRate: 18,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    active: true,
    legacyAliasIds: ['hikvision-nvr-16ch', 'hikvision-ip-nvr-16ch']
  }
];
