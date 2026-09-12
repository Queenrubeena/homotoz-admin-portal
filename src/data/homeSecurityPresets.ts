import { Product, ProductUnitType } from '../types';

export interface AudioDoorPhoneItemDefinition {
  productId: string;
  name: string;
  category: 'Home Security';
  subCategory: 'Audio Door Phone';
  productType: 'Single Floor Kit';
  itemType: 'OUTDOOR_UNIT' | 'HANDSET' | 'WIRE' | 'POWER_SUPPLY' | 'LOCK' | 'INSTALLATION';
  brand: string;
  model: string;
  variant: string;
  specifications: string;
  description: string;
  basePrice: number;
  unitType: ProductUnitType;
  imageUrl: string;
  sortOrder: number;
  isPendingPrice?: boolean;
}

export interface AudioDoorPhoneItemTemplate extends AudioDoorPhoneItemDefinition {
  gstRate: number;
  finalPrice: number;
}

export type YashicomAudioDoorPhoneMasterTemplate = AudioDoorPhoneItemTemplate;

export function calculateGstForYashicomItem(
  item: AudioDoorPhoneItemDefinition,
  defaultHardwareGst: number = 18,
  defaultServiceGst: number = 18
): { gstRate: number; finalPrice: number } {
  const isService = item.itemType === 'INSTALLATION' || item.unitType === 'Per Service';
  const gstRate = isService ? Number(defaultServiceGst ?? 18) : Number(defaultHardwareGst ?? 18);
  const finalPrice = item.basePrice > 0 ? Math.round(item.basePrice + (item.basePrice * gstRate) / 100) : 0;
  return { gstRate, finalPrice };
}

/**
 * Official master definitions for the Yashicom Audio Door Phone Single Floor Kit items.
 * Category: Home Security
 * Subcategory: Audio Door Phone
 * Type: Single Floor Kit
 * Brand: Yashicom
 *
 * Items:
 * - Single Floor Outdoor Unit = ₹1,880
 * - Handset = ₹1,150
 * - 8 Core Wire = ₹20 / meter
 * - ADPS Power Supply = ₹0 (Price pending director confirmation / editable from Admin Portal)
 * - Electronic Lock = ₹1,970 (Notice: Welder needed for iron gates)
 * - Installation Charges = ₹1,500
 */
export const RAW_YASHICOM_AUDIO_DOOR_PHONE_MASTER_DEFINITIONS: AudioDoorPhoneItemDefinition[] = [
  {
    productId: 'yashicom-adp-outdoor-single-floor',
    name: 'Single Floor Outdoor Unit',
    category: 'Home Security',
    subCategory: 'Audio Door Phone',
    productType: 'Single Floor Kit',
    itemType: 'OUTDOOR_UNIT',
    brand: 'Yashicom',
    model: 'YASH-ADP-ODU-1F',
    variant: '1-Button Surface / Flush Mount',
    specifications: 'Weatherproof metallic faceplate, dual-way audio intercom, night LED backlight button, door lock relay trigger port.',
    description: 'Yashicom Single Floor Outdoor Bell Station with high-gain microphone and noise-filtered speaker for clear visitor voice.',
    basePrice: 1880,
    unitType: 'Per Piece',
    sortOrder: 1,
    imageUrl: 'https://images.unsplash.com/photo-1558002038-1055907df827?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'yashicom-adp-handset-indoor',
    name: 'Handset',
    category: 'Home Security',
    subCategory: 'Audio Door Phone',
    productType: 'Single Floor Kit',
    itemType: 'HANDSET',
    brand: 'Yashicom',
    model: 'YASH-ADP-HS-01',
    variant: 'Wall Mount Audio Handset',
    specifications: 'Electronic chime ringtone, high sensitivity handset, lock release switch button, 2-level chime volume adjuster.',
    description: 'Yashicom Slim Wall-Mount Indoor Audio Handset with ergonomic receiver and instant electronic lock release trigger.',
    basePrice: 1150,
    unitType: 'Per Piece',
    sortOrder: 2,
    imageUrl: 'https://images.unsplash.com/photo-1596524430615-b46475ddff6e?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'yashicom-adp-8core-wire-meter',
    name: '8 Core Wire',
    category: 'Home Security',
    subCategory: 'Audio Door Phone',
    productType: 'Single Floor Kit',
    itemType: 'WIRE',
    brand: 'Yashicom',
    model: 'YASH-CABLE-8CORE-CU',
    variant: '8 Core Shielded Copper Wire',
    specifications: 'Pure copper conductors, PVC insulated shielding, noise resistant, supports long-distance intercom and lock power delivery.',
    description: 'Heavy-Duty 8 Core Intercom & Door Phone Cable designed for noise-free signal transmission and electronic lock power.',
    basePrice: 20,
    unitType: 'Per Meter',
    sortOrder: 3,
    imageUrl: 'https://images.unsplash.com/photo-1544725176-7c40e5a71c5e?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'yashicom-adp-adps-power-supply',
    name: 'ADPS Power Supply',
    category: 'Home Security',
    subCategory: 'Audio Door Phone',
    productType: 'Single Floor Kit',
    itemType: 'POWER_SUPPLY',
    brand: 'Yashicom',
    model: 'YASH-ADPS-12V2A',
    variant: '12V 2A Regulated Adapter',
    specifications: 'Regulated 12V 2A DC output, built-in surge protector, auto thermal shutdown, dedicated lock burst trigger coil.',
    description: 'Dedicated ADPS Power Supply Unit ensuring continuous power for both the audio intercom station and electronic lock impulse. (Price pending - set by Admin).',
    basePrice: 0,
    unitType: 'Per Piece',
    sortOrder: 4,
    isPendingPrice: true,
    imageUrl: 'https://images.unsplash.com/photo-1588508065123-287b28e013da?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'yashicom-adp-electronic-lock',
    name: 'Electronic Lock',
    category: 'Home Security',
    subCategory: 'Audio Door Phone',
    productType: 'Single Floor Kit',
    itemType: 'LOCK',
    brand: 'Yashicom',
    model: 'YASH-ELOCK-RIM-SS',
    variant: 'Stainless Steel Rim Lock with Keys',
    specifications: 'Heavy duty SS body, reversible latch for inward/outward gates, manual mechanical key override (3 keys included).',
    description: 'Heavy-Duty Stainless Steel Electronic Rim Door Lock for main gates and security doors. Compatible with handset buzzer unlock.',
    basePrice: 1970,
    unitType: 'Per Piece',
    sortOrder: 5,
    imageUrl: 'https://images.unsplash.com/photo-1558002038-1055907df827?w=600&auto=format&fit=crop&q=80'
  },
  {
    productId: 'yashicom-adp-installation-charges',
    name: 'Installation Charges',
    category: 'Home Security',
    subCategory: 'Audio Door Phone',
    productType: 'Single Floor Kit',
    itemType: 'INSTALLATION',
    brand: 'Yashicom',
    model: 'SRV-ADP-INST-1F',
    variant: 'Single Floor Professional Setup',
    specifications: 'Outdoor unit wall mounting, handset fixation, through-wall wire routing, lock wiring & calibration, operational training.',
    description: 'Complete on-site installation, handset fixation, outdoor station mounting, cabling connection and sound testing by certified technician.',
    basePrice: 1500,
    unitType: 'Per Service',
    sortOrder: 6,
    imageUrl: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=600&auto=format&fit=crop&q=80'
  }
];

export function getYashicomAudioDoorPhonePresets(
  defaultHardwareGst: number = 18,
  defaultServiceGst: number = 18
): AudioDoorPhoneItemTemplate[] {
  return RAW_YASHICOM_AUDIO_DOOR_PHONE_MASTER_DEFINITIONS.map((def) => {
    const isService = def.itemType === 'INSTALLATION' || def.unitType === 'Per Service';
    const gstRate = isService ? Number(defaultServiceGst ?? 18) : Number(defaultHardwareGst ?? 18);
    const finalPrice = def.basePrice > 0 ? Math.round(def.basePrice + (def.basePrice * gstRate) / 100) : 0;

    return {
      ...def,
      gstRate,
      finalPrice
    };
  });
}
