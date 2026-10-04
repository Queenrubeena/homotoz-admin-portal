import React from 'react';
import { CCTVItemGroup, CCTV_ITEM_GROUPS, Product } from '../../types';
import { isDvrProduct } from '../../services/firestoreService';
import { isRecorderProduct, classifyRecorderType } from '../../utils/recorderClassifier';
import { 
  Camera, 
  HardDrive, 
  Network,
  Database, 
  Zap, 
  Cable, 
  Cpu, 
  Box, 
  Layers, 
  Wrench,
  Grid,
  LucideIcon
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  Camera,
  HardDrive,
  Network,
  Database,
  Zap,
  Cable,
  Cpu,
  Box,
  Layers,
  Wrench
};

interface CCTVItemGroupFilterProps {
  selectedGroup: 'ALL' | CCTVItemGroup;
  onSelectGroup: (group: 'ALL' | CCTVItemGroup) => void;
  products: Product[];
}

export const CCTVItemGroupFilter: React.FC<CCTVItemGroupFilterProps> = ({
  selectedGroup,
  onSelectGroup,
  products
}) => {
  // Count CCTV products in each group
  const cctvProducts = products.filter(
    (p) =>
      p.category === 'CCTV' ||
      p.categoryName === 'CCTV' ||
      p.categoryId === 'cat-cctv' ||
      isDvrProduct(p)
  );

  return (
    <div className="bg-slate-50/90 p-2 rounded-2xl border border-slate-200/90 shadow-xs">
      <div className="flex items-center justify-between px-2 pb-1.5 pt-0.5 border-b border-slate-200/60 mb-1.5">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">CCTV Catalog Groups</span>
          <span className="text-[10px] text-slate-500 font-medium">Firestore Master Structure for Android Configurator</span>
        </div>
        <span className="text-[10px] text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
          {cctvProducts.length} Items
        </span>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
        {/* All CCTV Items */}
        <button
          type="button"
          onClick={() => onSelectGroup('ALL')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            selectedGroup === 'ALL'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 bg-white border border-slate-200'
          }`}
        >
          <Grid className="w-3.5 h-3.5" />
          <span>All CCTV</span>
          <span
            className={`ml-1 px-1.5 py-0.2 rounded-md text-[10px] font-bold ${
              selectedGroup === 'ALL' ? 'bg-blue-500/40 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {cctvProducts.length}
          </span>
        </button>

        {/* Individual Item Groups */}
        {CCTV_ITEM_GROUPS.map((grp) => {
          const IconComp = ICON_MAP[grp.iconName] || Box;
          const count = cctvProducts.filter((p) => {
            if (grp.key === 'DVR') {
              return isRecorderProduct(p) && classifyRecorderType(p) === 'DVR';
            }
            if (grp.key === 'NVR') {
              return isRecorderProduct(p) && classifyRecorderType(p) === 'NVR';
            }
            if (grp.key === 'DVR_NVR') {
              return isDvrProduct(p);
            }
            return p.itemType === grp.key;
          }).length;
          const isSelected = selectedGroup === grp.key;

          return (
            <button
              key={grp.key}
              type="button"
              onClick={() => onSelectGroup(grp.key)}
              title={grp.description}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                isSelected
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-200/70 hover:text-slate-900 bg-white border border-slate-200'
              }`}
            >
              <IconComp className="w-3.5 h-3.5 shrink-0" />
              <span>{grp.shortLabel}</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-md text-[10px] font-bold ${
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
  );
};
