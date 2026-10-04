import React from 'react';
import { Product, CCTV_CAMERA_TYPES, CCTV_ITEM_GROUPS } from '../../types';
import { Modal } from '../common/Modal';
import { Badge } from '../common/Badge';
import { Camera, Edit2, Image as ImageIcon, CheckCircle, Tag, Layers, Clock, ShieldCheck } from 'lucide-react';

interface ProductDetailsModalProps {
  product: Product | null;
  onClose: () => void;
  onEdit: (product: Product) => void;
}

export const ProductDetailsModal: React.FC<ProductDetailsModalProps> = ({
  product,
  onClose,
  onEdit
}) => {
  if (!product) return null;

  const basePrice = product.basePrice || product.price || 0;
  const gstPercent = product.gstPercent || product.gstRate || 18;
  const gstAmount = Math.round((basePrice * gstPercent) / 100);
  const finalPrice = product.finalPrice || basePrice + gstAmount;
  const unitType = product.unitType || 'Per Piece';
  const itemGroupMeta = CCTV_ITEM_GROUPS.find(g => g.key === product.itemType);
  const displayBrand = product.brand === 'Proteq' ? 'Prama' : (product.brand || 'Prama');
  const displayName = (product.name || product.productName || 'Catalog Product Details').replace(/\bProteq\b/gi, 'Prama');
  const displaySku = (product.sku || product.productId || product.id || '').replace(/^proteq-/i, 'prama-');

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={displayName}
      subtitle={`SKU: ${displaySku} | Brand: ${displayBrand}`}
      maxWidth="2xl"
    >
      <div className="space-y-5">
        {/* Top Product Snapshot */}
        <div className="flex flex-col sm:flex-row gap-5 items-start">
          <div className="w-full sm:w-44 h-44 rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0 shadow-2xs">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-300">
                <ImageIcon className="w-10 h-10" />
              </div>
            )}
          </div>

          <div className="space-y-2.5 flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                {product.category}
              </span>

              {product.itemType && (
                <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
                  {itemGroupMeta?.shortLabel || product.itemType}
                </span>
              )}

              {product.category === 'CCTV' && (
                product.cameraType || product.productType ? (
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1">
                    <Camera className="w-3 h-3" />
                    {product.cameraType || product.productType}
                  </span>
                ) : null
              )}

              <Badge status={product.isActive || product.active ? 'Active' : 'Inactive'} size="sm" />
            </div>

            <div>
              <div className="text-[11px] text-slate-400 font-medium">Model / SKU:</div>
              <div className="text-sm font-bold font-mono text-slate-900">{product.model || displaySku}</div>
            </div>

            <div>
              <div className="text-[11px] text-slate-400 font-medium">Variant / Capacity:</div>
              <div className="text-xs font-semibold text-slate-800">{product.variant || 'Standard'}</div>
            </div>

            {/* Price Breakdown Box */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">Base Catalog Rate:</span>
                <span className="font-bold text-slate-900">₹{basePrice.toLocaleString('en-IN')} / {unitType}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">GST ({gstPercent}%):</span>
                <span className="font-semibold text-slate-700">+₹{gstAmount.toLocaleString('en-IN')}</span>
              </div>
              <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-blue-900">Total Customer Invoiced:</span>
                <span className="text-base font-extrabold text-blue-700">
                  ₹{finalPrice.toLocaleString('en-IN')} <span className="text-xs font-bold text-blue-500">/ {unitType}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Technical Specifications */}
        <div>
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-1.5">
            Technical Specifications
          </h4>
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed font-mono whitespace-pre-wrap">
            {product.specifications || product.specification || 'Standard specification'}
          </div>
        </div>

        {/* Description */}
        {product.description && (
          <div>
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-1.5">
              Catalog Description
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed p-3 bg-slate-50 rounded-xl border border-slate-200">
              {product.description}
            </p>
          </div>
        )}

        {/* Metadata Footer & Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>Updated: {product.updatedAt || product.createdAt || 'Firestore Synchronized'}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onEdit(product);
              }}
              className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm shadow-blue-600/20"
              title="Edit Product"
            >
              <Edit2 className="w-3.5 h-3.5" />
              Edit Product
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
