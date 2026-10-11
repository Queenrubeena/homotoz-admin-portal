import { Product, CCTVItemGroup, ProductUnitType, CCTVCameraType } from '../types';
import { INITIAL_SETTINGS } from './mockData';

export interface ProteqCatalogItemDefinition {
  productId: string;
  name: string;
  itemType: CCTVItemGroup;
  category: 'CCTV';
  subCategory?: string;
  productType?: string;
  channels?: string;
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
  productCost?: number;
  profitAmount?: number;
  unitType: ProductUnitType;
  imageUrl: string;
}

export interface ProteqCatalogItemTemplate extends ProteqCatalogItemDefinition {
  gstRate: number;
  finalPrice: number;
}

/**
 * Raw master definitions for the 21 Prama CCTV Catalog Items.
 * All prices are pre-tax Base Prices (INR).
 */
export const RAW_PROTEQ_CCTV_MASTER_DEFINITIONS: ProteqCatalogItemDefinition[] = [
  // 1. DVRs (Hardware)
  {
    productId: 'cpplus-hd-dvr-4ch',
    name: 'CP Plus 4CH DVR',
    itemType: 'DVR_NVR',
    category: 'CCTV',
    brand: 'CP Plus',
    model: 'CP-UVR-0401E1-CS',
    variant: '4 Channel HD DVR',
    specifications: '4-Channel Video Recording, 1080p Lite / 720p Support, H.265+ Video Compression, 1 SATA Port up to 6TB, HDMI & VGA Simultaneous Output, Mobile App Live View',
    description: 'CP Plus 4 Channel Full HD Digital Video Recorder (CP-UVR-0401E1-CS) with H.265+ compression, 1080p real-time recording, HDMI & VGA output, and mobile app surveillance.',
    basePrice: 2700,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'proteq-hd-dvr-4ch',
    name: 'Prama DVR 4 Channel',
    itemType: 'DVR_NVR',
    category: 'CCTV',
    brand: 'Prama',
    model: 'PRA-DVR-04CH-5M',
    variant: '4 Channel HD DVR',
    specifications: '4-Channel HD Video Recording, H.265+ Compression, 5MP Resolution Support, HDMI/VGA Output, Mobile App Live Streaming',
    description: 'Prama 4-Channel High-Definition Digital Video Recorder with real-time remote monitoring and smart motion alert support.',
    basePrice: 4680,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'proteq-hd-dvr-8ch',
    name: 'Prama DVR 8 Channel',
    itemType: 'DVR_NVR',
    category: 'CCTV',
    brand: 'Prama',
    model: 'PRA-DVR-08CH-5M',
    variant: '8 Channel HD DVR',
    specifications: '8-Channel HD Video Recording, H.265+ Pro Encoding, Audio over Coax Support, Cloud P2P App Sync, 1 SATA up to 8TB',
    description: 'Prama 8-Channel Surveillance DVR engineered for medium homes, retail shops, and commercial offices.',
    basePrice: 5265,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'proteq-hd-dvr-16ch',
    name: 'Prama DVR 16 Channel',
    itemType: 'DVR_NVR',
    category: 'CCTV',
    brand: 'Prama',
    model: 'PRA-DVR-16CH-5M',
    variant: '16 Channel HD DVR',
    specifications: '16-Channel Video Recording, 2 SATA Port Support (up to 16TB), Smart AI Motion Detection, Multi-screen Live Display',
    description: 'Prama 16-Channel Commercial Video Recorder for warehouses, educational campuses, and industrial sites.',
    basePrice: 8775,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80'
  },

  // 2. Cameras (Hardware) - 2 MP ONLY
  {
    productId: 'proteq-hd-camera-bullet-3mp',
    name: 'Prama 2 MP HD Camera - Colour View + Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Prama',
    model: 'PRA-CAM-2MP-BULLET-CVM',
    variant: 'Colour View + Mic',
    specifications: '2.0 Megapixel Optical Sensor, 24/7 Full-Color Night Vision, Built-in High-Sensitivity Microphone, IP67 Weatherproof Metal Housing, 30m Warm Light Range',
    description: 'Prama High-End 2 MP Full Color Outdoor Bullet Camera equipped with built-in audio pickup microphone and crystal clear color night vision.',
    basePrice: 1330,
    unitType: 'Per Piece',
    imageUrl: ''
  },
  {
    productId: 'proteq-hd-camera-dome-3mp',
    name: 'Prama 2 MP HD Camera - Colour View + Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'Prama',
    model: 'PRA-CAM-2MP-DOME-CVM',
    variant: 'Colour View + Mic',
    specifications: '2.0 Megapixel Optical Resolution, Full-Color Night Capture, Integrated Audio Mic, Wide 105° Viewing Angle, Sleek Ceiling Dome Mount',
    description: 'Prama Aesthetic 2 MP Indoor Dome Camera with built-in microphone for home living rooms, office cabins, and cash counters.',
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
    brand: 'Refurbished',
    model: 'REFURB-HDD-500GB-SURV',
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
    brand: 'WD',
    model: 'WD10PURZ',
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
    brand: 'WD',
    model: 'WD20PURZ',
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
    brand: 'WD',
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
    brand: 'WD',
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
    brand: 'Prama',
    model: 'PRA-SMPS-04CH-12V5A',
    variant: '4 Channel 12V 5A SMPS',
    specifications: 'Input 100-240V AC, Output 12V DC 5A, 4 Separate Fuse-Protected Channels, Short Circuit & Overload Protection, Metal Casing',
    description: 'Prama 4-Channel Regulated CCTV Power Supply with surge suppression and individual channel isolation.',
    basePrice: 585,
    unitType: 'Per Unit',
    imageUrl: ''
  },
  {
    productId: 'proteq-hd-smps-8ch',
    name: 'SMPS 8 Channel',
    itemType: 'POWER_SUPPLY',
    category: 'CCTV',
    brand: 'Prama',
    model: 'PRA-SMPS-08CH-12V10A',
    variant: '8 Channel 12V 10A SMPS',
    specifications: 'Input 100-240V AC, Output 12V DC 10A, 8 Channel Regulated Power Distribution, LED Indicators per Channel, Heavy Duty Cooling Fan',
    description: 'Prama 8-Channel Industrial Grade Power Supply for multi-camera CCTV installations.',
    basePrice: 880,
    unitType: 'Per Unit',
    imageUrl: ''
  },
  {
    productId: 'proteq-hd-smps-16ch',
    name: 'SMPS 16 Channel',
    itemType: 'POWER_SUPPLY',
    category: 'CCTV',
    brand: 'Prama',
    model: 'PRA-SMPS-16CH-12V20A',
    variant: '16 Channel 12V 20A SMPS',
    specifications: 'Input 100-240V AC, Output 12V DC 20A, 16 Channel Power Strip, Automatic Voltage Regulation, Thermal Cutoff Protection',
    description: 'Prama 16-Channel Centralized Power Supply designed for heavy commercial and campus security arrays.',
    basePrice: 1875,
    unitType: 'Per Unit',
    imageUrl: ''
  },

  // 4b. PoE Network Switches (IP CCTV Accessories)
  {
    productId: 'cctv-ip-poe-4ch',
    name: 'POE 4 Channel',
    itemType: 'POWER_SUPPLY',
    category: 'CCTV',
    subCategory: 'IP',
    productType: 'POE Switch',
    channels: '4CH',
    brand: 'Prama',
    model: 'PRA-POE-04CH-100M',
    variant: '4 Port PoE Switch (10/100M)',
    specifications: '4 PoE 10/100M Ports (IEEE 802.3af/at) + 2 Uplink Ethernet Ports, 65W Total Power Budget, 250m Long Distance Transmission Mode, 4KV Surge Protection, Metal Housing',
    description: 'Prama 4-Port PoE Network Switch engineered specifically for IP security cameras with plug-and-play operation and centralized power delivery.',
    basePrice: 1981,
    productCost: 1450,
    profitAmount: 450,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'cctv-ip-poe-8ch',
    name: 'POE 8 Channel',
    itemType: 'POWER_SUPPLY',
    category: 'CCTV',
    subCategory: 'IP',
    productType: 'POE Switch',
    channels: '8CH',
    brand: 'Prama',
    model: 'PRA-POE-08CH-100M',
    variant: '8 Port PoE Switch (10/100M)',
    specifications: '8 PoE 10/100M Ports (IEEE 802.3af/at) + 2 Gigabit Uplink Ports, 120W Total Power Budget, Intelligent Power Prioritization, 250m Extended Mode, 6KV Lightning Protection',
    description: 'Prama 8-Port Commercial PoE Network Switch designed for high-resolution IP surveillance setups with stable Gigabit bandwidth and overload protection.',
    basePrice: 3226,
    productCost: 2400,
    profitAmount: 700,
    unitType: 'Per Unit',
    imageUrl: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600&auto=format&fit=crop&q=80'
  },

  // 5. Cable & Wiring (Hardware)
  {
    productId: 'proteq-hd-cable-3plus1',
    name: 'CCTV 3+1 Wire',
    itemType: 'CABLE',
    category: 'CCTV',
    brand: 'Prama',
    model: 'PRA-CBL-3PLUS1-CU',
    variant: '3+1 Pure Copper CCTV Cable',
    specifications: 'Coaxial Video Core with 3 Insulated Power/Audio Copper Wires, Flame Retardant PVC Sheath, Low Signal Attenuation, Weather Proof',
    description: 'Prama Premium 3+1 Pure Copper Coaxial CCTV Cable ensuring zero video noise and stable long-distance power transmission.',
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
    brand: 'Prama',
    model: 'PRA-CON-BNC-COPPER',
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
    brand: 'Prama',
    model: 'PRA-CON-DC-MALE',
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
    brand: 'Prama',
    model: 'PRA-BOX-PVC-4X4',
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
    brand: 'Prama',
    model: 'PRA-RCK-2U-WALL',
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
    brand: 'Prama',
    model: 'PRA-RCK-4U-WALL',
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
    brand: 'Prama',
    model: 'PRA-RCK-6U-WALL',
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
    brand: 'Prama',
    model: 'PRA-SRV-INST-CAM',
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
 * Calculates final price given base price and tax percentage without adding full GST to base.
 */
export function calculateFinalPriceWithGst(basePrice: number, _gstRate: number = 18): number {
  return Number(basePrice) || 0;
}

/**
 * Generates the complete list of 21 Prama CCTV Catalog Items dynamically
 * by evaluating the specific GST rate configured for hardware vs. service/labor.
 */
export function getPramaCatalogPresets(
  hardwareGstRate: number = INITIAL_SETTINGS.defaultHardwareGst,
  serviceGstRate: number = INITIAL_SETTINGS.defaultServiceGst
): PramaCatalogItemTemplate[] {
  return RAW_PRAMA_CCTV_MASTER_DEFINITIONS.map((def) => {
    const effectiveGstRate = getGstRateForItemType(def.itemType, hardwareGstRate, serviceGstRate);
    const finalPrice = calculateFinalPriceWithGst(def.basePrice, effectiveGstRate);

    return {
      ...def,
      gstRate: effectiveGstRate,
      finalPrice: finalPrice
    };
  });
}

export type PramaCatalogItemDefinition = ProteqCatalogItemDefinition;
export type PramaCatalogItemTemplate = ProteqCatalogItemTemplate;
export const RAW_PRAMA_CCTV_MASTER_DEFINITIONS = RAW_PROTEQ_CCTV_MASTER_DEFINITIONS;
export const PRAMA_CCTV_MASTER_PRESETS: PramaCatalogItemTemplate[] = getPramaCatalogPresets();

// Backward compatibility aliases
export const getProteqCatalogPresets = getPramaCatalogPresets;
export const PROTEQ_CCTV_MASTER_PRESETS: ProteqCatalogItemTemplate[] = PRAMA_CCTV_MASTER_PRESETS;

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
export type CCTVFormFactor = 'Bullet' | 'Dome' | 'PTZ' | 'Cube' | 'Pan-Tilt' | 'Speed Dome' | string;
export type CCTVBrandName = 'Prama' | 'CP Plus' | 'Hikvision';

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
  sku?: string;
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
  // 1. PRAMA (Resolution: 2 MP ONLY, Variants: Basic, Mic, Colour View + Mic)
  // Supports BOTH Bullet and Dome form factors for all 3 variants.
  // Preserves existing Firestore product IDs (proteq-hd-camera-bullet-3mp & proteq-hd-camera-dome-3mp)
  // ==========================================
  // Basic
  {
    productId: 'prama-hd-camera-2mp-basic-bullet',
    name: 'Prama 2 MP HD Camera - Basic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Prama',
    brandId: 'brand-prama',
    model: 'PT-NC212B-F',
    variant: 'Basic',
    specifications: '2.0 Megapixel 1080p Optical Sensor, Standard IR Night Vision up to 20m, Weatherproof Bullet Housing, Coaxial Video Output',
    description: 'Prama 2 MP high-definition outdoor/indoor surveillance bullet camera (Basic IR Vision)',
    basePrice: 1250,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['prama-hd-camera-2mp-basic-bullet', 'prama-hd-camera-2mp-basic']
  },
  {
    productId: 'prama-hd-camera-2mp-basic-dome',
    name: 'Prama 2 MP HD Camera - Basic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'Prama',
    brandId: 'brand-prama',
    model: 'PT-NC212D-F',
    variant: 'Basic',
    specifications: '2.0 Megapixel 1080p Full HD Optical Sensor, Standard IR Night Vision up to 20m, Compact Ceiling Dome Housing, Coaxial Video Output',
    description: 'Prama 2 MP high definition indoor ceiling dome surveillance camera (Basic IR Vision)',
    basePrice: 1200,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['prama-hd-camera-2mp-basic-dome']
  },
  // Mic
  {
    productId: 'prama-hd-camera-2mp-mic-bullet',
    name: 'Prama 2 MP HD Camera - Audio Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Prama',
    brandId: 'brand-prama',
    model: 'PT-NC212B-M',
    variant: 'Mic',
    specifications: '2.0 Megapixel Full HD 1080p Optical Sensor, Built-in High Sensitivity Audio Microphone, Audio Over Coax, Weatherproof Bullet Housing',
    description: 'Prama 2 MP surveillance bullet camera with integrated audio pickup microphone for sound recording',
    basePrice: 1450,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['prama-hd-camera-2mp-mic-bullet']
  },
  {
    productId: 'prama-hd-camera-2mp-mic-dome',
    name: 'Prama 2 MP HD Camera - Audio Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'Prama',
    brandId: 'brand-prama',
    model: 'PT-NC212D-M',
    variant: 'Mic',
    specifications: '2.0 Megapixel Full HD 1080p Optical Sensor, Built-in High Sensitivity Audio Microphone, Audio Over Coax, Ceiling Dome Housing',
    description: 'Prama 2 MP ceiling dome surveillance camera with integrated audio pickup microphone',
    basePrice: 1420,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1558002038-1055907df827?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['prama-hd-camera-2mp-mic-dome']
  },
  // Colour View + Mic (Preserves existing Firestore documents proteq-hd-camera-bullet-3mp and proteq-hd-camera-dome-3mp)
  {
    productId: 'proteq-hd-camera-bullet-3mp',
    name: 'Prama 2 MP HD Camera - Colour View + Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Prama',
    brandId: 'brand-prama',
    model: 'PT-NC212B-CVM',
    variant: 'Colour View + Mic',
    specifications: '2.0 Megapixel Optical Sensor, 24/7 Full Color Night Vision with Warm White Lights, Integrated Audio Mic, IP67 All-Weather Housing',
    description: 'Prama 2 MP premium full color night vision bullet camera with built-in microphone for vivid round-the-clock surveillance.',
    basePrice: 1330,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['proteq-hd-camera-bullet-3mp', 'prama-hd-camera-2mp-colour-bullet', 'prama-hd-camera-2mp-colour-view-mic-bullet']
  },
  {
    productId: 'proteq-hd-camera-dome-3mp',
    name: 'Prama 2 MP HD Camera - Colour View + Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'HD Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'Prama',
    brandId: 'brand-prama',
    model: 'PT-NC212D-CVM',
    variant: 'Colour View + Mic',
    specifications: '2.0 Megapixel Optical Sensor, Full-Color Night Capture, Integrated Audio Mic, Wide 105° Viewing Angle, Sleek Ceiling Dome Mount',
    description: 'Prama Aesthetic 2 MP Indoor Dome Camera with built-in microphone for home living rooms, office cabins, and cash counters.',
    basePrice: 1239,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['proteq-hd-camera-dome-3mp', 'prama-hd-camera-2mp-colour-dome', 'prama-hd-camera-2mp-colour-view-mic-dome']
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

// =========================================================================
// IP CAMERA MASTER CATALOG (Network POE Cameras - Prama, CP Plus, Hikvision)
// With separate Bullet (Outdoor) and Dome (Indoor) form factors per model
// =========================================================================
export const RAW_IP_CAMERA_CATALOG: CCTVFormFactorVariantDefinition[] = [
  // 1. Prama IP Cameras
  {
    productId: 'proteq-ip-camera-3mp-bullet',
    name: 'Prama 3 MP IP Camera - Colour with Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'IP Camera',
    resolution: '3 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Prama',
    brandId: 'brand-prama',
    model: 'PRA-IP-3MP-BULLET-CLR',
    variant: '3 MP Colour with Mic',
    specifications: '3 Megapixel High Performance CMOS, PoE (802.3af), 24/7 Full Color Night Vision, Integrated Audio Mic, IP67 Weatherproof Outdoor Metal Housing',
    description: 'Prama 3 MP POE IP Network Bullet Camera with full color night capture and integrated microphone for high reliability outdoor monitoring.',
    basePrice: 2100,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['proteq-ip-camera-3mp-bullet', 'prama-ip-camera-3mp-bullet']
  },
  {
    productId: 'proteq-ip-camera-3mp-dome',
    name: 'Prama 3 MP IP Camera - Colour with Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'IP Camera',
    resolution: '3 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'Prama',
    brandId: 'brand-prama',
    model: 'PRA-IP-3MP-DOME-CLR',
    variant: '3 MP Colour with Mic',
    specifications: '3 Megapixel Optical Sensor, PoE Enabled, 24/7 Color Night View, Built-in Mic, Discreet Ceiling Dome Enclosure',
    description: 'Prama 3 MP POE IP Network Dome Camera with crystal clear color video and studio-grade audio capture for indoor residential & office installations.',
    basePrice: 1950,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['proteq-ip-camera-3mp-dome', 'prama-ip-camera-3mp-dome']
  },
  {
    productId: 'proteq-ip-camera-5mp-bullet',
    name: 'Prama 5 MP IP Camera - 3K Colour with Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'IP Camera',
    resolution: '5 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Prama',
    brandId: 'brand-prama',
    model: 'PRA-IP-5MP-BULLET-CLR',
    variant: '5 MP 3K Colour with Mic',
    specifications: '5 Megapixel Ultra HD 3K Sensor, PoE Supported, AI Human & Vehicle Detection, Full-Time Color Light, IP67 Protection',
    description: 'Prama 5 MP Ultra HD IP Network Bullet Camera with advanced edge analytics, smart human tracking alerts, and warm light color night vision.',
    basePrice: 2850,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['proteq-ip-camera-5mp-bullet', 'prama-ip-camera-5mp-bullet']
  },
  {
    productId: 'proteq-ip-camera-5mp-dome',
    name: 'Prama 5 MP IP Camera - 3K Colour with Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'IP Camera',
    resolution: '5 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'Prama',
    brandId: 'brand-prama',
    model: 'PRA-IP-5MP-DOME-CLR',
    variant: '5 MP 3K Colour with Mic',
    specifications: '5 Megapixel 3K Sensor, PoE, Built-in Mic, Smart IR & Warm Light Color Imaging, Sleek Eyeball Ceiling Dome',
    description: 'Prama 5 MP Ultra HD IP Dome Camera providing pristine indoor detail, wide optical coverage, and clear audio transmission.',
    basePrice: 2700,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['proteq-ip-camera-5mp-dome', 'prama-ip-camera-5mp-dome']
  },

  // 2. CP Plus IP Cameras
  {
    productId: 'cpplus-ip-camera-2mp-basic-bullet',
    name: 'CP Plus 2 MP IP Camera - Basic IR (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'IP Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-UNC-TA21L2-V3',
    variant: 'Basic IR',
    specifications: '2 Megapixel Full HD 1080p, H.265+ Compression, PoE Supported, 30m Smart IR Range, IP67 Weatherproof Bullet',
    description: 'CP Plus 2 MP Coral Series IP Bullet Camera offering durable exterior surveillance with low-bandwidth H.265+ encoding.',
    basePrice: 2350,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['cpplus-ip-camera-2mp-basic-bullet']
  },
  {
    productId: 'cpplus-ip-camera-2mp-basic-dome',
    name: 'CP Plus 2 MP IP Camera - Basic IR (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'IP Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-UNC-DA21L2-V3',
    variant: 'Basic IR',
    specifications: '2 Megapixel Full HD 1080p, PoE Supported, 30m Smart IR Range, Compact Ceiling Dome, Micro SD Slot Support',
    description: 'CP Plus 2 MP Network Dome Camera engineered for seamless indoor security with PoE plug-and-play capability.',
    basePrice: 2200,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['cpplus-ip-camera-2mp-basic-dome']
  },
  {
    productId: 'cpplus-ip-camera-2mp-mic-bullet',
    name: 'CP Plus 2 MP IP Camera - Audio Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'IP Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-UNC-TA21L2-M',
    variant: 'Audio Mic',
    specifications: '2 Megapixel CMOS, Built-in Mic for Audio Recording, PoE Supported, 30m IR Range, IP67 Protection',
    description: 'CP Plus 2 MP Network Bullet Camera with integrated high sensitivity audio pickup and reliable outdoor night vision.',
    basePrice: 2650,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['cpplus-ip-camera-2mp-mic-bullet']
  },
  {
    productId: 'cpplus-ip-camera-2mp-mic-dome',
    name: 'CP Plus 2 MP IP Camera - Audio Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'IP Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-UNC-DA21L2-M',
    variant: 'Audio Mic',
    specifications: '2 Megapixel Sensor, Built-in Mic, PoE Enabled, 30m Smart IR, Ceiling Eyeball Dome Housing',
    description: 'CP Plus 2 MP Indoor Audio Dome IP Camera with clear voice pickup and discreet commercial aesthetics.',
    basePrice: 2500,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1558002038-1055907df827?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['cpplus-ip-camera-2mp-mic-dome']
  },
  {
    productId: 'cpplus-ip-camera-4mp-colour-mic-bullet',
    name: 'CP Plus 4 MP IP Camera - Colour View + Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'IP Camera',
    resolution: '4 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-UNC-TA41L3-M',
    variant: 'Colour View + Mic',
    specifications: '4 Megapixel Quad HD Resolution, 24/7 Full Colour Night Vision, Integrated Audio Mic, PoE Supported, IP67 Housing',
    description: 'CP Plus 4 MP Premium Full Colour IP Bullet Camera delivering vivid round-the-clock color video and audio.',
    basePrice: 3450,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['cpplus-ip-camera-4mp-colour-mic-bullet']
  },
  {
    productId: 'cpplus-ip-camera-4mp-colour-mic-dome',
    name: 'CP Plus 4 MP IP Camera - Colour View + Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'IP Camera',
    resolution: '4 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-UNC-DA41L3-M',
    variant: 'Colour View + Mic',
    specifications: '4 Megapixel Quad HD, 24/7 Color Night View, Built-in Mic, PoE, Precision Indoor Ceiling Dome',
    description: 'CP Plus 4 MP Indoor Colour Dome IP Camera with high-fidelity optics and warm light night illumination.',
    basePrice: 3300,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['cpplus-ip-camera-4mp-colour-mic-dome']
  },

  // 3. Hikvision IP Cameras
  {
    productId: 'hikvision-ip-camera-2mp-basic-bullet',
    name: 'Hikvision 2 MP IP Camera - Basic IR (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'IP Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CD1023G0E-I',
    variant: 'Basic IR',
    specifications: '2 Megapixel 1080p, EXIR 2.0 IR up to 30m, PoE, 3D DNR, DWDR, IP67 Robust Bullet Housing',
    description: 'Hikvision 2 MP EXIR IP Network Bullet Camera offering professional grade perimeter security and night visibility.',
    basePrice: 2450,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['hikvision-ip-camera-2mp-basic-bullet']
  },
  {
    productId: 'hikvision-ip-camera-2mp-basic-dome',
    name: 'Hikvision 2 MP IP Camera - Basic IR (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'IP Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CD1123G0E-I',
    variant: 'Basic IR',
    specifications: '2 Megapixel CMOS, EXIR 2.0 IR up to 30m, PoE, IK10 Vandal-Resistant, IP67 Protection Dome',
    description: 'Hikvision 2 MP Vandal-Proof IP Dome Camera engineered for public areas, retail counters, and indoor entries.',
    basePrice: 2350,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['hikvision-ip-camera-2mp-basic-dome']
  },
  {
    productId: 'hikvision-ip-camera-2mp-colour-mic-bullet',
    name: 'Hikvision 2 MP IP Camera - ColorVu + Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'IP Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CD1027G2-LUF',
    variant: 'ColorVu + Mic',
    specifications: '2 Megapixel ColorVu Technology, F1.0 Lens, 24/7 Color Video, Built-in Mic, PoE Supported, IP67 Metal Enclosure',
    description: 'Hikvision 2 MP ColorVu IP Bullet Camera with 24/7 vivid color capture and synchronized microphone recording.',
    basePrice: 3250,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['hikvision-ip-camera-2mp-colour-mic-bullet']
  },
  {
    productId: 'hikvision-ip-camera-2mp-colour-mic-dome',
    name: 'Hikvision 2 MP IP Camera - ColorVu + Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'IP Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CD1327G2-LUF',
    variant: 'ColorVu + Mic',
    specifications: '2 Megapixel ColorVu Turret Dome, F1.0 Super Aperture, Built-in Mic, Warm Light up to 30m, PoE Supported',
    description: 'Hikvision 2 MP ColorVu Indoor Turret Dome Camera offering continuous full-spectrum illumination and audio surveillance.',
    basePrice: 3150,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['hikvision-ip-camera-2mp-colour-mic-dome']
  },
  {
    productId: 'hikvision-ip-camera-4mp-colour-mic-bullet',
    name: 'Hikvision 4 MP IP Camera - ColorVu + Mic (Bullet)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'IP Camera',
    resolution: '4 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CD1047G2-LUF',
    variant: 'ColorVu + Mic',
    specifications: '4 Megapixel Quad HD (2560x1440), ColorVu 24/7 Color, Built-in Mic, Smart AI Motion 2.0, PoE, IP67 Protection',
    description: 'Hikvision 4 MP Flagship ColorVu IP Bullet Camera with AI deep learning classification and studio clarity color optics.',
    basePrice: 4250,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['hikvision-ip-camera-4mp-colour-mic-bullet']
  },
  {
    productId: 'hikvision-ip-camera-4mp-colour-mic-dome',
    name: 'Hikvision 4 MP IP Camera - ColorVu + Mic (Dome)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'IP Camera',
    resolution: '4 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Dome',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2CD1347G2-LUF',
    variant: 'ColorVu + Mic',
    specifications: '4 Megapixel 2.5K Resolution, F1.0 ColorVu, Built-in Mic, PoE, Motion 2.0 AI Detection, Turret Dome Housing',
    description: 'Hikvision 4 MP High-Resolution ColorVu Turret Dome Camera engineered for critical indoor detail and clear audio recording.',
    basePrice: 4150,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['hikvision-ip-camera-4mp-colour-mic-dome']
  }
];

// =========================================================================
// WIFI CAMERA MASTER CATALOG (Wireless Smart Cameras - Prama, CP Plus, Hikvision)
// With separate models for Pan-Tilt (Indoor) and Weatherproof (Outdoor)
// =========================================================================
export const RAW_WIFI_CAMERA_CATALOG: CCTVFormFactorVariantDefinition[] = [
  // 1. Prama WiFi Cameras
  {
    productId: 'proteq-wifi-camera-3mp-pt',
    name: 'Prama 3 MP Smart WiFi Camera - 360° Pan-Tilt',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'WiFi Camera',
    resolution: '3 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Pan-Tilt',
    brand: 'Prama',
    brandId: 'brand-prama',
    model: 'PRA-WIFI-3MP-PT',
    variant: '360° Pan-Tilt Indoor',
    specifications: '3 Megapixel 2K Resolution, 355° Pan & 90° Tilt, Two-Way Audio Talk, Micro SD up to 256GB, Motion Tracking, Cloud Sync',
    description: 'Prama 3 MP Wireless Pan & Tilt Smart Camera with seamless mobile app live streaming and two-way voice communication.',
    basePrice: 1850,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['proteq-wifi-camera-3mp-pt', 'prama-wifi-camera-3mp-pt']
  },
  {
    productId: 'proteq-wifi-camera-3mp-outdoor',
    name: 'Prama 3 MP Outdoor Weatherproof WiFi Camera',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'WiFi Camera',
    resolution: '3 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Prama',
    brandId: 'brand-prama',
    model: 'PRA-WIFI-3MP-OUT',
    variant: 'Outdoor Bullet with Spotlight',
    specifications: '3 Megapixel Full Color Night Vision, Dual WiFi Antennas, Active Siren & Spotlight Deterrent, IP66 Weatherproof, SD Card Support',
    description: 'Prama 3 MP Outdoor Wireless Security Camera equipped with active deterrence siren and dual-antenna long-range wireless connectivity.',
    basePrice: 2150,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['proteq-wifi-camera-3mp-outdoor', 'prama-wifi-camera-3mp-outdoor']
  },

  // 2. CP Plus WiFi Cameras (EzyKam)
  {
    productId: 'cpplus-wifi-camera-2mp-pt',
    name: 'CP Plus EzyKam 2 MP Pan-Tilt Smart WiFi Camera (CP-E28Q)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'WiFi Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Pan-Tilt',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-E28Q',
    sku: 'CP-E28Q',
    variant: 'Pan-Tilt Indoor',
    specifications: '2 Megapixel 1080p, 360° Panoramic View, Two-Way Audio, Motion Detection Alerts, Alexa & Google Assistant Compatible, SD Slot up to 128GB, Model CP-E28Q',
    description: 'CP Plus EzyKam 2 MP Smart Security Camera (CP-E28Q) featuring 360-degree rotation and clear two-way intercom audio.',
    basePrice: 1699,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['cpplus-wifi-camera-2mp-pt', 'CP-E28Q', 'e28q', 'CP-E25A']
  },
  {
    productId: 'cpplus-wifi-camera-3mp-pt',
    name: 'CP Plus EzyKam+ 3 MP 360° Pan-Tilt Camera (CP-P34Q)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'WiFi Camera',
    resolution: '3 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Pan-Tilt',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-P34Q',
    sku: 'CP-P34Q',
    variant: '360° Audio Pan-Tilt',
    specifications: '3 Megapixel 2K Ultra Clear Video, Smart AI Auto Human Tracking, Superior Night Vision, Privacy Shutter Mode, SD Card up to 256GB, Model CP-P34Q',
    description: 'CP Plus EzyKam+ 3 MP High Resolution Pan-Tilt Camera (CP-P34Q) with smart human motion tracking and instant push alerts.',
    basePrice: 1999,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['cpplus-wifi-camera-3mp-pt', 'CP-P34Q', 'p34q']
  },
  {
    productId: 'cpplus-wifi-camera-4mp-outdoor',
    name: 'CP Plus EzyKam+ 4 MP Outdoor Wireless Camera with Siren (CP-243Q)',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'WiFi Camera',
    resolution: '4 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-243Q',
    sku: 'CP-243Q',
    variant: 'Outdoor Weatherproof with Siren',
    specifications: '4 Megapixel Quad HD, Full Color Night Vision, High-Decibel Siren Alert, IP66 Weatherproof, Two-Way Audio, Long Range WiFi, Model CP-243Q',
    description: 'CP Plus EzyKam+ 4 MP Heavy-Duty Outdoor Wireless Camera (CP-243Q) engineered for gates, parking lots, and compound security.',
    basePrice: 2699,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['cpplus-wifi-camera-4mp-outdoor', 'CP-243Q', '243q']
  },

  // 3. Hikvision WiFi Cameras (EZVIZ)
  {
    productId: 'hikvision-wifi-camera-2mp-pt',
    name: 'Hikvision EZVIZ C6N 2 MP Pan-Tilt Smart Security Camera',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'WiFi Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Pan-Tilt',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'CS-C6N-2MP',
    variant: 'Pan-Tilt Smart IR',
    specifications: '2 Megapixel 1080p, Smart IR Night Vision up to 10m, Zero Blind Spots 360° Field, Sleep Mode for Privacy, Micro SD up to 256GB',
    description: 'Hikvision EZVIZ C6N 2 MP Smart WiFi Pan & Tilt Camera delivering reliable indoor surveillance with zero blind spots.',
    basePrice: 1950,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['hikvision-wifi-camera-2mp-pt']
  },
  {
    productId: 'hikvision-wifi-camera-3mp-pt',
    name: 'Hikvision EZVIZ H6c 3 MP 2K Pan & Tilt Indoor WiFi Camera',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'WiFi Camera',
    resolution: '3 MP',
    indoorOutdoor: 'Indoor',
    cameraStyle: 'Pan-Tilt',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'CS-H6c-3MP',
    variant: '2K Color Pan-Tilt',
    specifications: '3 Megapixel 2K Resolution, Smart Tracking, Starlight Night Color, Auto Patrol Mode, Dual-Band WiFi Support',
    description: 'Hikvision EZVIZ H6c 3 MP 2K Smart Home Camera with auto tracking and crisp high-definition two-way audio.',
    basePrice: 2250,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['hikvision-wifi-camera-3mp-pt']
  },
  {
    productId: 'hikvision-wifi-camera-4mp-outdoor',
    name: 'Hikvision EZVIZ C3W Pro 4 MP Color Night Vision Outdoor WiFi Camera',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'WiFi Camera',
    resolution: '4 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Bullet',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'CS-C3W-4MP',
    variant: 'Color Night Vision Bullet',
    specifications: '4 Megapixel 2K+ Video, Full Color Night Vision with Warm Spotlights, AI Human Detection, Customizable Voice Alerts, IP67 Metal Enclosure',
    description: 'Hikvision EZVIZ C3W Pro 4 MP Outdoor Wireless Camera with active defense light and sound deterrence.',
    basePrice: 3450,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['hikvision-wifi-camera-4mp-outdoor']
  }
];

// =========================================================================
// PTZ CAMERA MASTER CATALOG (Speed Domes & Optical Zoom - Prama, CP Plus, Hikvision)
// With high precision motorized zoom and 360° continuous rotation
// =========================================================================
export const RAW_PTZ_CAMERA_CATALOG: CCTVFormFactorVariantDefinition[] = [
  // 1. Prama PTZ Cameras
  {
    productId: 'proteq-ptz-camera-2mp-15x',
    name: 'Prama 2 MP 15x Optical Zoom High Speed PTZ Dome',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'PTZ Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Speed Dome',
    brand: 'Prama',
    brandId: 'brand-prama',
    model: 'PRA-PTZ-2MP-15X',
    variant: '15x Optical Zoom Speed Dome',
    specifications: '2 Megapixel 1080p, 15x Motorized Optical Zoom, 100m Infrared Night Vision, 360° Endless Pan, High Speed 200°/s Preset, IP66 Weatherproof',
    description: 'Prama Commercial 2 MP PTZ Speed Dome Camera with 15x optical zoom for expansive estates, perimeter gates, and commercial premises.',
    basePrice: 14500,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['proteq-ptz-camera-2mp-15x', 'prama-ptz-camera-2mp-15x']
  },
  {
    productId: 'proteq-ptz-camera-4mp-25x',
    name: 'Prama 4 MP 25x Optical Zoom Network PTZ Camera with Laser IR',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'PTZ Camera',
    resolution: '4 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Speed Dome',
    brand: 'Prama',
    brandId: 'brand-prama',
    model: 'PRA-PTZ-4MP-25X',
    variant: '25x Laser Speed Dome',
    specifications: '4 Megapixel Quad HD, 25x Optical Zoom, 150m Laser IR Night Range, Smart AI Tracking, Auto Patrol & Preset Touring, Heavy-Duty IP67 Aluminum',
    description: 'Prama Flagship 4 MP Network PTZ Camera with 25x laser long-range optical zoom and autonomous target auto-tracking.',
    basePrice: 22500,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['proteq-ptz-camera-4mp-25x', 'prama-ptz-camera-4mp-25x']
  },

  // 2. CP Plus PTZ Cameras
  {
    productId: 'cpplus-ptz-camera-2mp-25x',
    name: 'CP Plus 2 MP 25x Optical Zoom IR Network PTZ Speed Dome',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'PTZ Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Speed Dome',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-VNP-2025L15',
    variant: '25x Network Speed Dome',
    specifications: '2 Megapixel Full HD, 25x Optical Zoom, 150m Smart IR Range, Starlight Technology, Ultra-Fast 300°/s Pan Speed, IP66 & Lightning Protection',
    description: 'CP Plus 2 MP High-Speed Network PTZ Dome Camera equipped with Starlight low-light sensitivity and 25x optical zoom precision.',
    basePrice: 18900,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['cpplus-ptz-camera-2mp-25x']
  },
  {
    productId: 'cpplus-ptz-camera-4mp-32x',
    name: 'CP Plus 4 MP 32x Optical Zoom Starlight PTZ Camera',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'PTZ Camera',
    resolution: '4 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Speed Dome',
    brand: 'CP Plus',
    brandId: 'brand-cp-plus',
    model: 'CP-VNP-4032L20',
    variant: '32x Starlight Speed Dome',
    specifications: '4 Megapixel Quad HD, 32x Optical Zoom, 200m Smart IR Range, True WDR (120dB), Deep Learning Auto Tracking 3.0, IP67 & IK10 Vandal-Proof',
    description: 'CP Plus 4 MP Enterprise Optical PTZ Camera engineered for highways, factories, and sensitive industrial perimeters.',
    basePrice: 29500,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['cpplus-ptz-camera-4mp-32x']
  },

  // 3. Hikvision PTZ Cameras
  {
    productId: 'hikvision-ptz-camera-2mp-15x',
    name: 'Hikvision 2 MP 15x Powered-by-DarkFighter IR Network Speed Dome',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'PTZ Camera',
    resolution: '2 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Speed Dome',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2DE4215IW-DE',
    variant: '15x DarkFighter Speed Dome',
    specifications: '2 Megapixel CMOS, 15x Optical Zoom, DarkFighter Ultra Low-Light Performance, 100m IR Range, WDR 120dB, IP66 Weatherproof',
    description: 'Hikvision 2 MP DarkFighter PTZ Speed Dome Camera delivering crystal sharp images in near total darkness with 15x optical zoom.',
    basePrice: 21500,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['hikvision-ptz-camera-2mp-15x']
  },
  {
    productId: 'hikvision-ptz-camera-4mp-25x',
    name: 'Hikvision 4 MP 25x Optical Zoom DarkFighter Network PTZ Speed Dome',
    itemType: 'CAMERA',
    category: 'CCTV',
    cameraType: 'PTZ Camera',
    resolution: '4 MP',
    indoorOutdoor: 'Outdoor',
    cameraStyle: 'Speed Dome',
    brand: 'Hikvision',
    brandId: 'brand-hikvision',
    model: 'DS-2DE4425IW-DE',
    variant: '25x DarkFighter Speed Dome',
    specifications: '4 Megapixel Quad HD, 25x Optical Zoom, DarkFighter Technology, 100m IR, Deep Learning Target Tracking, Face Capture Support, IP66 Housing',
    description: 'Hikvision 4 MP DarkFighter Network PTZ Dome with deep learning auto tracking and ultra-long range optical magnification.',
    basePrice: 32000,
    unitType: 'Per Piece',
    imageUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80',
    legacyAliasIds: ['hikvision-ptz-camera-4mp-25x']
  }
];

// Combined CCTV Camera Master Definitions across all 4 categories (HD, IP, WiFi, PTZ)
export const ALL_CCTV_CAMERA_CATALOG: CCTVFormFactorVariantDefinition[] = [
  ...RAW_CCTV_FORM_FACTOR_CATALOG,
  ...RAW_IP_CAMERA_CATALOG,
  ...RAW_WIFI_CAMERA_CATALOG,
  ...RAW_PTZ_CAMERA_CATALOG
];


