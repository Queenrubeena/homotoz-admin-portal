import { Product, CCTVItemGroup, ProductUnitType, CCTVCameraType } from '../types';
import { INITIAL_SETTINGS } from './mockData';

export interface ProteqCatalogItemDefinition {
  productId: string;
  name: string;
  itemType: CCTVItemGroup;
  category: 'CCTV';
  cameraType?: CCTVCameraType;
  resolution?: string;
  indoorOutdoor?: 'Indoor' | 'Outdoor' | 'Indoor/Outdoor';
  cameraStyle?: 'Bullet' | 'Dome' | 'PTZ' | 'Cube';
  brand: string;
  model: string;
  variant: string;
  specifications: string;
  description: string;
  basePrice: number;
  unitType: ProductUnitType;
  imageUrl: string;
}

export interface ProteqCatalogItemTemplate extends ProteqCatalogItemDefinition {
  gstRate: number;
  finalPrice: number;
}

/**
 * Raw master definitions for the 21 Proteq CCTV Catalog Items.
 * All prices are pre-tax Base Prices (INR).
 */
export const RAW_PROTEQ_CCTV_MASTER_DEFINITIONS: ProteqCatalogItemDefinition[] = [
  // 1. DVRs (Hardware)
  {
    productId: 'proteq-hd-dvr-4ch',
    name: 'DVR 4 Channel',
    itemType: 'DVR_NVR',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'PRO-DVR-04CH-5M',
    variant: '4 Channel HD DVR',
    specifications: '4-Channel HD Video Recording, H.265+ Compression, 5MP Resolution Support, HDMI/VGA Output, Mobile App Live Streaming',
    description: 'Proteq 4-Channel High-Definition Digital Video Recorder with real-time remote monitoring and smart motion alert support.',
    basePrice: 4680,
    unitType: 'Per Unit',
    imageUrl: ''
  },
  {
    productId: 'proteq-hd-dvr-8ch',
    name: 'DVR 8 Channel',
    itemType: 'DVR_NVR',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'PRO-DVR-08CH-5M',
    variant: '8 Channel HD DVR',
    specifications: '8-Channel HD Video Recording, H.265+ Pro Encoding, Audio over Coax Support, Cloud P2P App Sync, 1 SATA up to 8TB',
    description: 'Proteq 8-Channel Surveillance DVR engineered for medium homes, retail shops, and commercial offices.',
    basePrice: 5265,
    unitType: 'Per Unit',
    imageUrl: ''
  },
  {
    productId: 'proteq-hd-dvr-16ch',
    name: 'DVR 16 Channel',
    itemType: 'DVR_NVR',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'PRO-DVR-16CH-5M',
    variant: '16 Channel HD DVR',
    specifications: '16-Channel Video Recording, 2 SATA Port Support (up to 16TB), Smart AI Motion Detection, Multi-screen Live Display',
    description: 'Proteq 16-Channel Commercial Video Recorder for warehouses, educational campuses, and industrial sites.',
    basePrice: 8775,
    unitType: 'Per Unit',
    imageUrl: ''
  },

  // 2. Cameras (Hardware)
  {
    productId: 'proteq-hd-camera-bullet-3mp',
    name: 'Bullet Camera Outdoor 3MP HD Color + Mic',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '3MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Proteq',
    model: 'PRO-CAM-3MP-BULLET-CLR',
    variant: '3MP HD Color + Mic',
    specifications: '3.0 Megapixel 1296p Optical Sensor, 24/7 Full-Color Night Vision, Built-in High-Sensitivity Microphone, IP67 Weatherproof Metal Housing, 30m White Warm Light Range',
    description: 'Proteq High-End 3MP Full Color Outdoor Bullet Camera equipped with built-in audio pickup microphone and crystal clear color night vision.',
    basePrice: 1330,
    unitType: 'Per Piece',
    imageUrl: ''
  },
  {
    productId: 'proteq-hd-camera-dome-3mp',
    name: 'Dome Camera Indoor 3MP HD Color + Mic',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '3MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'Proteq',
    model: 'PRO-CAM-3MP-DOME-CLR',
    variant: '3MP HD Color + Mic',
    specifications: '3.0 Megapixel Optical Resolution, Full-Color Night Capture, Integrated Audio Mic, Wide 105° Viewing Angle, Sleek Ceiling Dome Mount',
    description: 'Proteq Aesthetic 3MP Indoor Dome Camera with built-in microphone for home living rooms, office cabins, and cash counters.',
    basePrice: 1239,
    unitType: 'Per Piece',
    imageUrl: ''
  },

  // 3. Storage / Hard Drives (Hardware)
  {
    productId: 'proteq-hd-hdd-500gb',
    name: 'Hard Disk 500GB',
    itemType: 'STORAGE',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'PRO-HDD-500GB-SURV',
    variant: '500GB Surveillance HDD',
    specifications: '500GB Capacity, 24/7 Continuous Surveillance Duty Cycle, SATA 6Gb/s Interface, 64MB Cache, Low Power Consumption',
    description: 'Surveillance optimized 500GB Hard Drive suitable for 2-4 camera setups recording continuous video.',
    basePrice: 2730,
    unitType: 'Per Unit',
    imageUrl: ''
  },
  {
    productId: 'proteq-hd-hdd-1tb',
    name: 'Hard Disk 1TB',
    itemType: 'STORAGE',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'PRO-HDD-1TB-SURV',
    variant: '1TB Surveillance HDD',
    specifications: '1000GB (1TB) Capacity, AllFrame Technology, 24x7 High-Write Workload, 5400 RPM, Engineered for Security NVR/DVR Systems',
    description: 'High-reliability 1TB Surveillance Hard Drive providing up to 15-20 days of recording for standard multi-camera systems.',
    basePrice: 6750,
    unitType: 'Per Unit',
    imageUrl: ''
  },
  {
    productId: 'proteq-hd-hdd-2tb',
    name: 'Hard Disk 2TB',
    itemType: 'STORAGE',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'PRO-HDD-2TB-SURV',
    variant: '2TB Surveillance HDD',
    specifications: '2000GB (2TB) Capacity, 64MB Cache, 180TB/year Workload Rating, Vibration Resistant, 24x7 Non-Stop Operation',
    description: '2TB High Performance Surveillance Hard Disk Drive recommended for 4 to 8 camera installations.',
    basePrice: 10389,
    unitType: 'Per Unit',
    imageUrl: ''
  },
  {
    productId: 'proteq-hd-hdd-4tb-wd',
    name: 'Hard Disk 4TB WD',
    itemType: 'STORAGE',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'WD-PURPLE-4TB-SURV',
    variant: '4TB WD Purple Surveillance HDD',
    specifications: '4TB Capacity, Western Digital Purple Series, AllFrame 4K Streaming Support, 256MB Cache, Up to 64 HD Cameras Support',
    description: 'Western Digital Purple 4TB Surveillance Internal Hard Disk engineered specifically for high-definition 24/7 security recording.',
    basePrice: 19834,
    unitType: 'Per Unit',
    imageUrl: ''
  },
  {
    productId: 'proteq-hd-hdd-6tb-wd',
    name: 'Hard Disk 6TB WD',
    itemType: 'STORAGE',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'WD-PURPLE-6TB-SURV',
    variant: '6TB WD Purple Surveillance HDD',
    specifications: '6TB High Capacity, Western Digital Purple Series, 256MB High-Speed Buffer, Enterprise Class Reliability, 1.5M Hours MTBF',
    description: 'Western Digital Purple 6TB Enterprise Surveillance Drive for long-term recording archive and multiple camera streams.',
    basePrice: 28290,
    unitType: 'Per Unit',
    imageUrl: ''
  },

  // 4. Power Supply / SMPS (Hardware)
  {
    productId: 'proteq-hd-smps-4ch',
    name: 'SMPS 4 Channel',
    itemType: 'POWER_SUPPLY',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'PRO-SMPS-04CH-12V5A',
    variant: '4 Channel 12V 5A SMPS',
    specifications: 'Input 100-240V AC, Output 12V DC 5A, 4 Separate Fuse-Protected Channels, Short Circuit & Overload Protection, Metal Casing',
    description: 'Proteq 4-Channel Regulated CCTV Power Supply with surge suppression and individual channel isolation.',
    basePrice: 585,
    unitType: 'Per Unit',
    imageUrl: ''
  },
  {
    productId: 'proteq-hd-smps-8ch',
    name: 'SMPS 8 Channel',
    itemType: 'POWER_SUPPLY',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'PRO-SMPS-08CH-12V10A',
    variant: '8 Channel 12V 10A SMPS',
    specifications: 'Input 100-240V AC, Output 12V DC 10A, 8 Channel Regulated Power Distribution, LED Indicators per Channel, Heavy Duty Cooling Fan',
    description: 'Proteq 8-Channel Industrial Grade Power Supply for multi-camera CCTV installations.',
    basePrice: 880,
    unitType: 'Per Unit',
    imageUrl: ''
  },
  {
    productId: 'proteq-hd-smps-16ch',
    name: 'SMPS 16 Channel',
    itemType: 'POWER_SUPPLY',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'PRO-SMPS-16CH-12V20A',
    variant: '16 Channel 12V 20A SMPS',
    specifications: 'Input 100-240V AC, Output 12V DC 20A, 16 Channel Power Strip, Automatic Voltage Regulation, Thermal Cutoff Protection',
    description: 'Proteq 16-Channel Centralized Power Supply designed for heavy commercial and campus security arrays.',
    basePrice: 1875,
    unitType: 'Per Unit',
    imageUrl: ''
  },

  // 5. Cable & Wiring (Hardware)
  {
    productId: 'proteq-hd-cable-3plus1',
    name: 'CCTV 3+1 Wire',
    itemType: 'CABLE',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'PRO-CBL-3PLUS1-CU',
    variant: '3+1 Pure Copper CCTV Cable',
    specifications: 'Coaxial Video Core with 3 Insulated Power/Audio Copper Wires, Flame Retardant PVC Sheath, Low Signal Attenuation, Weather Proof',
    description: 'Proteq Premium 3+1 Pure Copper Coaxial CCTV Cable ensuring zero video noise and stable long-distance power transmission.',
    basePrice: 19,
    unitType: 'Per Meter',
    imageUrl: ''
  },

  // 6. Connectors (Hardware)
  {
    productId: 'proteq-hd-connector-bnc',
    name: 'BNC Connector',
    itemType: 'CONNECTOR',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'PRO-CON-BNC-COPPER',
    variant: 'High Grade Copper BNC Pin',
    specifications: 'Pure Copper Center Pin, Spring Strain Relief, Twist-On / Solderless Secure Locking, 75 Ohm Impedance Matched',
    description: 'Heavy duty BNC Video Connector for clear, noise-free coaxial connection between CCTV cameras and DVR.',
    basePrice: 30,
    unitType: 'Per Piece',
    imageUrl: ''
  },
  {
    productId: 'proteq-hd-connector-dc',
    name: 'DC Connector',
    itemType: 'CONNECTOR',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'PRO-CON-DC-MALE',
    variant: '12V DC Power Jack Connector',
    specifications: '2.1mm x 5.5mm Standard Male DC Barrel Jack, Screw Terminal Block Connection, Heavy Duty Plastic Mold, Polarity Marked (+/-)',
    description: 'Standard 12V DC Power Plug with screw terminals for fast, reliable power connection to surveillance cameras.',
    basePrice: 20,
    unitType: 'Per Piece',
    imageUrl: ''
  },

  // 7. PVC Box (Hardware)
  {
    productId: 'proteq-hd-pvc-box-4x4',
    name: 'Camera PVC Box',
    itemType: 'PVC_BOX',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'PRO-BOX-PVC-4X4',
    variant: '4x4 Weatherproof Junction Box',
    specifications: 'High-Impact ABS Plastic, 4x4 Inch Internal Cavity, Rubber Gasket Waterproof Seal, Conceals BNC & DC Connectors neatly',
    description: 'Weather-resistant PVC Camera Junction Box for clean wall mounting and complete connector protection from moisture and dust.',
    basePrice: 80,
    unitType: 'Per Piece',
    imageUrl: ''
  },

  // 8. Equipment Racks (Hardware)
  {
    productId: 'proteq-hd-rack-2u',
    name: 'Rack 2U',
    itemType: 'RACK',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'PRO-RCK-2U-WALL',
    variant: '2U Wall Mount DVR Enclosure',
    specifications: 'Powder-coated Mild Steel Body, Toughened Glass Front Door with Key Lock, Top Fan Cutout, Cable Entry Ports, Holds 4/8Ch DVR + SMPS',
    description: 'Compact 2U Wall-Mounted DVR Security Rack designed to lock and safeguard your DVR and power supply against tampering.',
    basePrice: 780,
    unitType: 'Per Unit',
    imageUrl: ''
  },
  {
    productId: 'proteq-hd-rack-4u',
    name: 'Rack 4U',
    itemType: 'RACK',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'PRO-RCK-4U-WALL',
    variant: '4U Wall Mount DVR/NVR Enclosure',
    specifications: '4U Height Standard 19-inch Mounting, Glass Door with Dual Key Lock, Side Vents, Dual Cable Grommets, Holds DVR, PoE Switch, SMPS & Router',
    description: 'Spacious 4U Wall Mount Rack for medium security installations accommodating DVR/NVR, PoE switches, and backup routers.',
    basePrice: 1170,
    unitType: 'Per Unit',
    imageUrl: ''
  },
  {
    productId: 'proteq-hd-rack-6u',
    name: 'Rack 6U',
    itemType: 'RACK',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'PRO-RCK-6U-WALL',
    variant: '6U Wall Mount Network Server Rack',
    specifications: 'Heavy Duty 6U Rack, 19-inch Standard Profile, Removable Side Panels, Integrated Equipment Shelf, Cooling Fan Included',
    description: 'Enterprise grade 6U Wall Mount Rack with active cooling and ample internal space for commercial surveillance hubs.',
    basePrice: 4980,
    unitType: 'Per Unit',
    imageUrl: ''
  },

  // 9. Installation Charges (Service / Labor)
  {
    productId: 'proteq-hd-installation-charge',
    name: 'Installation Charge',
    itemType: 'INSTALLATION',
    category: 'CCTV',
    brand: 'Proteq',
    model: 'PRO-SRV-INST-CAM',
    variant: 'Professional Camera Mounting & Termination',
    specifications: 'Drilling & Secure Camera Mounting, BNC & DC Pin Termination, PVC Box Alignment, Angle Calibration & Focus Tuning, DVR Connectivity Testing',
    description: 'Certified professional installation labor per camera point including mounting, crimping, alignment, and testing.',
    basePrice: 400,
    unitType: 'Per Camera',
    imageUrl: ''
  }
];

/**
 * Helper to determine the applicable GST percentage for a specific CCTV item group.
 * Hardware items (CAMERA, DVR_NVR, STORAGE, POWER_SUPPLY, CABLE, CONNECTOR, PVC_BOX, RACK) use hardware GST.
 * Service/Labor items (INSTALLATION) use service GST.
 */
export function getGstRateForItemType(
  itemType: CCTVItemGroup,
  hardwareGstRate: number = INITIAL_SETTINGS.defaultHardwareGst,
  serviceGstRate: number = INITIAL_SETTINGS.defaultServiceGst
): number {
  if (itemType === 'INSTALLATION') {
    return Number(serviceGstRate) || 18;
  }
  return Number(hardwareGstRate) || 18;
}

/**
 * Calculates final price given base price and tax percentage.
 */
export function calculateFinalPriceWithGst(basePrice: number, gstRate: number): number {
  const base = Number(basePrice) || 0;
  const rate = Number(gstRate) || 0;
  return Math.round(base + (base * rate) / 100);
}

/**
 * Generates the complete list of 21 Proteq CCTV Catalog Items dynamically
 * by evaluating the specific GST rate configured for hardware vs. service/labor.
 */
export function getProteqCatalogPresets(
  hardwareGstRate: number = INITIAL_SETTINGS.defaultHardwareGst,
  serviceGstRate: number = INITIAL_SETTINGS.defaultServiceGst
): ProteqCatalogItemTemplate[] {
  return RAW_PROTEQ_CCTV_MASTER_DEFINITIONS.map((def) => {
    const effectiveGstRate = getGstRateForItemType(def.itemType, hardwareGstRate, serviceGstRate);
    const finalPrice = calculateFinalPriceWithGst(def.basePrice, effectiveGstRate);

    return {
      ...def,
      gstRate: effectiveGstRate,
      finalPrice: finalPrice
    };
  });
}

/**
 * Default exported list evaluated with default app settings.
 */
export const PROTEQ_CCTV_MASTER_PRESETS: ProteqCatalogItemTemplate[] = getProteqCatalogPresets();

/**
 * -------------------------------------------------------------------------
 * CP PLUS 2.4 MP HD CAMERA VARIANT DEFINITIONS
 * Authoritative master catalog items for CP Plus 2.4 MP HD Camera.
 * 2.4 MP resolution is strictly fixed across all three variants:
 * 1. Basic (Standard IR Night Vision)
 * 2. Mic (Built-in Audio Pickup Microphone)
 * 3. Colour View + Mic (24/7 Full Color Night Vision + Built-in Mic)
 * -------------------------------------------------------------------------
 */
export interface CPPlus24MPVariantDefinition {
  productId: string;
  name: string;
  itemType: CCTVItemGroup;
  category: 'CCTV';
  cameraType: CCTVCameraType;
  resolution: '2.4 MP';
  indoorOutdoor: 'Outdoor' | 'Indoor' | 'Indoor/Outdoor';
  cameraStyle: 'Bullet' | 'Dome';
  brand: string;
  brandId: string;
  model: string;
  variant: 'Basic' | 'Mic' | 'Colour View + Mic';
  specifications: string;
  description: string;
  basePrice: number;
  unitType: ProductUnitType;
  imageUrl: string;
}

export const RAW_CP_PLUS_2_4_MP_VARIANTS: CPPlus24MPVariantDefinition[] = [
  {
    productId: 'cpplus-hd-camera-2.4mp-basic-bullet',
    name: 'CP Plus 2.4 MP HD Camera - Basic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2.4 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-USC-TA24L2-B',
    variant: 'Basic',
    specifications: '2.4 Megapixel Full HD 1080p Optical Sensor, Standard IR Night Vision up to 20m, Weatherproof Bullet Housing, Coaxial Video Output',
    description: 'CP Plus 2.4 MP high definition outdoor/indoor surveillance bullet camera (Basic IR Vision)',
    basePrice: 1350,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'cpplus-hd-camera-2.4mp-basic-dome',
    name: 'CP Plus 2.4 MP HD Camera - Basic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2.4 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-USC-DA24L2-D',
    variant: 'Basic',
    specifications: '2.4 Megapixel Full HD 1080p Optical Sensor, Standard IR Night Vision up to 20m, Compact Ceiling Dome Housing, Coaxial Video Output',
    description: 'CP Plus 2.4 MP high definition indoor ceiling dome surveillance camera (Basic IR Vision)',
    basePrice: 1320,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'cpplus-hd-camera-2.4mp-mic-bullet',
    name: 'CP Plus 2.4 MP HD Camera - Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2.4 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-USC-TA24L2-MB',
    variant: 'Mic',
    specifications: '2.4 Megapixel Full HD 1080p Optical Sensor, Built-in High Sensitivity Audio Microphone, Audio Over Coax, Weatherproof Bullet Housing',
    description: 'CP Plus 2.4 MP surveillance bullet camera with integrated audio pickup microphone for sound recording',
    basePrice: 1550,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'cpplus-hd-camera-2.4mp-mic-dome',
    name: 'CP Plus 2.4 MP HD Camera - Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2.4 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-USC-DA24L2-MD',
    variant: 'Mic',
    specifications: '2.4 Megapixel Full HD 1080p Optical Sensor, Built-in High Sensitivity Audio Microphone, Audio Over Coax, Ceiling Dome Housing',
    description: 'CP Plus 2.4 MP ceiling dome surveillance camera with integrated audio pickup microphone',
    basePrice: 1520,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1558002038-1055907df827?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'cpplus-hd-camera-2.4mp-colour-view-mic-bullet',
    name: 'CP Plus 2.4 MP HD Camera - Colour View + Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2.4 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-USC-TA24L2-CMB',
    variant: 'Colour View + Mic',
    specifications: '2.4 Megapixel Optical Sensor, 24/7 Full Colour Night Vision with Warm Light LEDs, Built-in Audio Mic, IP67 Weatherproof Bullet',
    description: 'CP Plus 2.4 MP premium full colour night vision bullet camera with built-in microphone for round-the-clock color clarity',
    basePrice: 1850,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'cpplus-hd-camera-2.4mp-colour-view-mic-dome',
    name: 'CP Plus 2.4 MP HD Camera - Colour View + Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2.4 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-USC-DA24L2-CMD',
    variant: 'Colour View + Mic',
    specifications: '2.4 Megapixel Optical Sensor, 24/7 Full Colour Night Vision with Warm Light LEDs, Built-in Audio Mic, Ceiling Dome Mount',
    description: 'CP Plus 2.4 MP premium full colour night vision dome camera with built-in microphone for interior rooms',
    basePrice: 1820,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80'
  }
];

/**
 * -------------------------------------------------------------------------
 * EXPANDED CCTV FORM FACTOR MASTER CATALOG (PROTEQ, CP PLUS, HIKVISION)
 * Supports BOTH Bullet and Dome form factors for all 3 brands.
 * Catalog structure:
 * Brand -> Camera Type (HD Camera) -> Resolution -> Variant -> Form Factor (Bullet / Dome)
 * -------------------------------------------------------------------------
 */
export type CCTVFormFactor = 'Bullet' | 'Dome';
export type CCTVBrandName = 'Proteq' | 'CP Plus' | 'Hikvision';

export interface CCTVFormFactorVariantDefinition {
  productId: string;
  name: string;
  itemType: CCTVItemGroup;
  category: 'CCTV';
  cameraType: CCTVCameraType;
  resolution: string;
  indoorOutdoor: 'Indoor' | 'Outdoor' | 'Indoor/Outdoor';
  cameraStyle: CCTVFormFactor;
  brand: CCTVBrandName;
  brandId: string;
  model: string;
  variant: string;
  specifications: string;
  description: string;
  basePrice: number;
  unitType: ProductUnitType;
  imageUrl: string;
  legacyAliasIds?: string[];
}

export const RAW_CCTV_FORM_FACTOR_CATALOG: CCTVFormFactorVariantDefinition[] = [
  // ==========================================
  // 1. PROTEQ (Resolution: 3 MP, Variant: 3 MP Colour with Mic)
  // ==========================================
  {
    productId: 'proteq-hd-camera-bullet-3mp',
    name: 'Proteq 3 MP HD Camera - Colour with Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '3 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Proteq',
    brandId: 'brand-proteq',
    model: 'PRO-CAM-3MP-BULLET-CLR',
    variant: '3 MP Colour with Mic',
    specifications: '3.0 Megapixel 1296p Optical Sensor, 24/7 Full-Color Night Vision, Built-in High-Sensitivity Microphone, IP67 Weatherproof Metal Housing, 30m Warm Light Range',
    description: 'Proteq High-End 3MP Full Color Outdoor Bullet Camera equipped with built-in audio pickup microphone and crystal clear color night vision.',
    basePrice: 1330,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['proteq-hd-camera-bullet-3mp']
  },
  {
    productId: 'proteq-hd-camera-dome-3mp',
    name: 'Proteq 3 MP HD Camera - Colour with Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '3 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'Proteq',
    brandId: 'brand-proteq',
    model: 'PRO-CAM-3MP-DOME-CLR',
    variant: '3 MP Colour with Mic',
    specifications: '3.0 Megapixel Optical Resolution, Full-Color Night Capture, Integrated Audio Mic, Wide 105° Viewing Angle, Sleek Ceiling Dome Mount',
    description: 'Proteq Aesthetic 3MP Indoor Dome Camera with built-in microphone for home living rooms, office cabins, and cash counters.',
    basePrice: 1239,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['proteq-hd-camera-dome-3mp']
  },

  // ==========================================
  // 2. CP PLUS (Resolution: 2.4 MP Fixed, Variants: Basic, Mic, Colour View + Mic)
  // ==========================================
  // Basic
  {
    productId: 'cpplus-hd-camera-2.4mp-basic-bullet',
    name: 'CP Plus 2.4 MP HD Camera - Basic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2.4 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-USC-TA24L2-B',
    variant: 'Basic',
    specifications: '2.4 Megapixel Full HD 1080p Optical Sensor, Standard IR Night Vision up to 20m, Weatherproof Bullet Housing, Coaxial Video Output',
    description: 'CP Plus 2.4 MP high definition outdoor/indoor surveillance bullet camera (Basic IR Vision)',
    basePrice: 1350,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['cpplus-hd-camera-2.4mp-basic']
  },
  {
    productId: 'cpplus-hd-camera-2.4mp-basic-dome',
    name: 'CP Plus 2.4 MP HD Camera - Basic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2.4 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-USC-DA24L2-D',
    variant: 'Basic',
    specifications: '2.4 Megapixel Full HD 1080p Optical Sensor, Standard IR Night Vision up to 20m, Compact Ceiling Dome Housing, Coaxial Video Output',
    description: 'CP Plus 2.4 MP high definition indoor ceiling dome surveillance camera (Basic IR Vision)',
    basePrice: 1320,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80'
  },

  // Mic
  {
    productId: 'cpplus-hd-camera-2.4mp-mic-bullet',
    name: 'CP Plus 2.4 MP HD Camera - Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2.4 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-USC-TA24L2-MB',
    variant: 'Mic',
    specifications: '2.4 Megapixel Full HD 1080p Optical Sensor, Built-in High Sensitivity Audio Microphone, Audio Over Coax, Weatherproof Bullet Housing',
    description: 'CP Plus 2.4 MP surveillance bullet camera with integrated audio pickup microphone for sound recording',
    basePrice: 1550,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['cpplus-hd-camera-2.4mp-mic']
  },
  {
    productId: 'cpplus-hd-camera-2.4mp-mic-dome',
    name: 'CP Plus 2.4 MP HD Camera - Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2.4 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-USC-DA24L2-MD',
    variant: 'Mic',
    specifications: '2.4 Megapixel Full HD 1080p Optical Sensor, Built-in High Sensitivity Audio Microphone, Audio Over Coax, Ceiling Dome Housing',
    description: 'CP Plus 2.4 MP ceiling dome surveillance camera with integrated audio pickup microphone',
    basePrice: 1520,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1558002038-1055907df827?w=600&auto=format&fit=crop&q=80'
  },

  // Colour View + Mic
  {
    productId: 'cpplus-hd-camera-2.4mp-colour-view-mic-bullet',
    name: 'CP Plus 2.4 MP HD Camera - Colour View + Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2.4 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-USC-TA24L2-CMB',
    variant: 'Colour View + Mic',
    specifications: '2.4 Megapixel Optical Sensor, 24/7 Full Colour Night Vision with Warm Light LEDs, Built-in Audio Mic, IP67 Weatherproof Bullet',
    description: 'CP Plus 2.4 MP premium full colour night vision bullet camera with built-in microphone for round-the-clock color clarity',
    basePrice: 1850,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['cpplus-hd-camera-2.4mp-colour-view-mic']
  },
  {
    productId: 'cpplus-hd-camera-2.4mp-colour-view-mic-dome',
    name: 'CP Plus 2.4 MP HD Camera - Colour View + Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2.4 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-USC-DA24L2-CMD',
    variant: 'Colour View + Mic',
    specifications: '2.4 Megapixel Optical Sensor, 24/7 Full Colour Night Vision with Warm Light LEDs, Built-in Audio Mic, Ceiling Dome Mount',
    description: 'CP Plus 2.4 MP premium full colour night vision dome camera with built-in microphone for interior rooms',
    basePrice: 1820,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80'
  },

  // ==========================================
  // 3. HIKVISION (Resolutions: 2 MP & 5 MP, Variants: Basic, Mic, Colour View + Mic)
  // ==========================================
  // --- Hikvision 2 MP ---
  // Basic (2 MP)
  {
    productId: 'hikvision-hd-camera-2mp-basic-bullet',
    name: 'Hikvision 2 MP HD Camera - Basic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CE16D0T-IRPF',
    variant: 'Basic',
    specifications: '2 Megapixel High-Performance CMOS Sensor, Smart IR Night Vision up to 20m, 4-in-1 Video Output Switchable (TVI/AHD/CVI/CVBS), IP67 Weatherproof Bullet Housing',
    description: 'Hikvision 2 MP Turbo HD Bullet Camera engineered for durable outdoor and indoor surveillance with Smart IR.',
    basePrice: 1400,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'hikvision-hd-camera-2mp-basic-dome',
    name: 'Hikvision 2 MP HD Camera - Basic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CE56D0T-IRPF',
    variant: 'Basic',
    specifications: '2 Megapixel CMOS Optical Sensor, Smart IR Night Vision up to 20m, Ceiling Turret/Dome Form Factor, 103° Wide View Angle',
    description: 'Hikvision 2 MP Indoor Turret/Dome Camera with high-definition clarity and discreet aesthetic mounting.',
    basePrice: 1350,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80'
  },

  // Mic (2 MP)
  {
    productId: 'hikvision-hd-camera-2mp-mic-bullet',
    name: 'Hikvision 2 MP HD Camera - Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CE16D0T-ITPFS',
    variant: 'Mic',
    specifications: '2 Megapixel CMOS Sensor, Built-in Mic with Audio over Coaxial Cable (AoC), 25m EXIR 2.0 Night Vision, IP67 Protection, Solid Bullet Enclosure',
    description: 'Hikvision 2 MP Audio Bullet Camera delivering synchronized audio and video recording over standard coaxial cable.',
    basePrice: 1650,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'hikvision-hd-camera-2mp-mic-dome',
    name: 'Hikvision 2 MP HD Camera - Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CE76D0T-ITPFS',
    variant: 'Mic',
    specifications: '2 Megapixel Sensor, Built-in High-Fidelity Audio Microphone, Audio Over Coax, 20m EXIR Smart IR, Sleek Ceiling Dome Enclosure',
    description: 'Hikvision 2 MP Indoor Audio Dome Camera with studio-quality audio capture and reliable infrared night vision.',
    basePrice: 1600,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1558002038-1055907df827?w=600&auto=format&fit=crop&q=80'
  },

  // Colour View + Mic (2 MP ColorVu Audio)
  {
    productId: 'hikvision-hd-camera-2mp-colour-view-mic-bullet',
    name: 'Hikvision 2 MP HD Camera - Colour View + Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CE10DF0T-FS',
    variant: 'Colour View + Mic',
    specifications: '2 Megapixel Full-Time ColorVu Technology, F1.0 Super Aperture, 24/7 Vivid Color Imaging, Built-in Audio Microphone, 20m Warm Light Range, IP67 Bullet',
    description: 'Hikvision 2 MP ColorVu Bullet Camera with 24/7 color monitoring and built-in audio pickup for total situational awareness.',
    basePrice: 1950,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'hikvision-hd-camera-2mp-colour-view-mic-dome',
    name: 'Hikvision 2 MP HD Camera - Colour View + Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CE70DF0T-PFS',
    variant: 'Colour View + Mic',
    specifications: '2 Megapixel Full-Time ColorVu Technology, F1.0 Super Aperture, Built-in Mic with Audio over Coaxial, 20m Warm White Lighting, Indoor Ceiling Dome',
    description: 'Hikvision 2 MP ColorVu Indoor Dome Camera featuring 24/7 color optics and built-in audio for premium indoor clarity.',
    basePrice: 1900,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80'
  },

  // --- Hikvision 5 MP ---
  // Basic (5 MP)
  {
    productId: 'hikvision-hd-camera-5mp-basic-bullet',
    name: 'Hikvision 5 MP HD Camera - Basic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '5 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CE16H0T-ITPF',
    variant: 'Basic',
    specifications: '5 Megapixel 3K Optical CMOS Sensor (2560x1944), EXIR 2.0 Night Vision up to 30m, 4-in-1 Switchable Video, Robust IP67 Weatherproof Bullet Housing',
    description: 'Hikvision 5 MP High-Resolution Turbo HD Bullet Camera designed for expansive outdoor perimeters and crystal sharp zooming.',
    basePrice: 2150,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'hikvision-hd-camera-5mp-basic-dome',
    name: 'Hikvision 5 MP HD Camera - Basic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '5 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CE56H0T-ITPF',
    variant: 'Basic',
    specifications: '5 Megapixel 3K CMOS Sensor, 20m EXIR Smart Infrared Night Vision, Wide 98° Lens, Premium Ceiling Turret/Dome Form Factor',
    description: 'Hikvision 5 MP Ultra High Resolution Indoor Dome Camera delivering crisp identification for retail stores and villas.',
    basePrice: 2080,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80'
  },

  // Mic (5 MP)
  {
    productId: 'hikvision-hd-camera-5mp-mic-bullet',
    name: 'Hikvision 5 MP HD Camera - Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '5 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CE16H0T-ITPFS',
    variant: 'Mic',
    specifications: '5 Megapixel High-Resolution Sensor, Integrated Audio Microphone, Audio Over Coax (AoC), 30m EXIR 2.0 Night Vision, IP67 Metal Housing',
    description: 'Hikvision 5 MP Audio Bullet Camera combining ultra high resolution 5MP recording with integrated audio transmission.',
    basePrice: 2450,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'hikvision-hd-camera-5mp-mic-dome',
    name: 'Hikvision 5 MP HD Camera - Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '5 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CE76H0T-ITPFS',
    variant: 'Mic',
    specifications: '5 Megapixel Optical Resolution, Built-in Microphone, Audio Over Coax, 20m Smart EXIR Night Range, Ceiling Eyeball Dome Design',
    description: 'Hikvision 5 MP Audio Dome Camera engineered for critical indoor monitoring requiring razor sharp 5MP details and clear audio.',
    basePrice: 2380,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1558002038-1055907df827?w=600&auto=format&fit=crop&q=80'
  },

  // Colour View + Mic (5 MP ColorVu Audio)
  {
    productId: 'hikvision-hd-camera-5mp-colour-view-mic-bullet',
    name: 'Hikvision 5 MP HD Camera - Colour View + Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '5 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CE10KF0T-FS',
    variant: 'Colour View + Mic',
    specifications: '5 Megapixel 3K ColorVu Optical System, 24/7 Full Color Night Vision with Warm Light up to 40m, Built-in High-Performance Audio Mic, IP67 Protection',
    description: 'Hikvision 5 MP Flagship 3K ColorVu Bullet Camera providing 24/7 full vivid color imaging and integrated audio surveillance.',
    basePrice: 2850,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'hikvision-hd-camera-5mp-colour-view-mic-dome',
    name: 'Hikvision 5 MP HD Camera - Colour View + Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '5 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CE72KF0T-FS',
    variant: 'Colour View + Mic',
    specifications: '5 Megapixel 3K ColorVu Optical System, 24/7 Full Color Night Vision with Warm Light, Built-in Audio Mic, Precision Ceiling Dome Enclosure',
    description: 'Hikvision 5 MP ColorVu Indoor Dome Camera delivering 24/7 color accuracy and built-in audio monitoring for high-end installations.',
    basePrice: 2780,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80'
  }
];

