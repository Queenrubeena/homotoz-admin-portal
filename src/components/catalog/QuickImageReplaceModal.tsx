import React, { useState, useRef } from 'react';
import { Product, ServiceItem } from '../../types';
import { Modal } from '../common/Modal';
import { Upload, X, Check, Loader2, AlertCircle, Sparkles, Image as ImageIcon } from 'lucide-react';
import { isItemMissingImage } from '../../hooks/useCatalogReadiness';

interface QuickImageReplaceModalProps {
  item: Product | ServiceItem | null;
  itemType: 'product' | 'service';
  onClose: () => void;
  onSaveImage: (id: string, fileOrUrl: File | string) => Promise<void>;
  addToast: (type: 'success' | 'error' | 'warning' | 'info', title: string, msg: string) => void;
}

export const QuickImageReplaceModal: React.FC<QuickImageReplaceModalProps> = ({
  item,
  itemType,
  onClose,
  onSaveImage,
  addToast
}) => {
  if (!item) return null;

  const rawItemName = 'productName' in item && item.productName ? item.productName : ('serviceName' in item ? item.serviceName : item.name || 'Item');
  const itemName = rawItemName.replace(/\bProteq\b/gi, 'Prama');
  const itemId = 'productId' in item && item.productId ? item.productId : item.id;
  const currentImageUrl = item.imageUrl || '';
  const isMissing = isItemMissingImage(item);

  const [inputMode, setInputMode] = useState<'upload' | 'url'>('upload');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imageUrlInput, setImageUrlInput] = useState<string>(currentImageUrl);
  const [previewUrl, setPreviewUrl] = useState<string>(currentImageUrl);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStep, setUploadStep] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image (PNG, JPG, WEBP).');
      return;
    }
    setError(null);
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inputMode === 'upload' && !selectedFile) {
      setError('Please choose or drop an image file first, or switch to Image URL tab.');
      return;
    }
    if (inputMode === 'url' && !imageUrlInput.trim()) {
      setError('Please enter a valid image URL.');
      return;
    }

    setIsUploading(true);
    setUploadStep(inputMode === 'upload' ? 'Compressing & uploading to Firebase Storage...' : 'Saving image URL to Firestore...');
    try {
      if (inputMode === 'upload' && selectedFile) {
        await onSaveImage(itemId, selectedFile);
      } else {
        await onSaveImage(itemId, imageUrlInput.trim());
      }
      addToast('success', 'Image Replaced Live', `Updated photograph for ${itemName}. Live in Firestore & Android App.`);
      onClose();
    } catch (err: any) {
      console.error('Image replace error:', err);
      setError(err?.message || 'Failed to update image. Please check network/storage connection.');
      addToast('error', 'Upload Failed', err?.message || 'Could not replace image.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`Replace ${itemType === 'product' ? 'Product' : 'Service'} Image`}
      subtitle={`Authoritative photo for "${itemName}" (SKU: ${itemId})`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isMissing && (
          <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Flagged for Catalog Production Launch</p>
              <p className="text-amber-700 text-[11px] mt-0.5">
                This item currently uses a placeholder or lacks an authentic photograph. Upload a clear product image to resolve this readiness flag.
              </p>
            </div>
          </div>
        )}

        {/* Live sync banner */}
        <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-xl text-blue-800 text-xs flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
          <span className="text-[11px] leading-tight">
            <strong>Real-Time Sync:</strong> The new image will immediately stream to the customer Android app without needing an APK rebuild.
          </span>
        </div>

        {/* Image Preview Area */}
        <div className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
          <div className="w-28 h-28 shrink-0 rounded-xl overflow-hidden bg-white border border-slate-200 flex items-center justify-center relative shadow-sm">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={itemName}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex flex-col items-center text-slate-400">
                <ImageIcon className="w-8 h-8 mb-1 opacity-50" />
                <span className="text-[10px]">No Photo</span>
              </div>
            )}
            {selectedFile && (
              <span className="absolute bottom-1 right-1 px-1.5 py-0.5 bg-emerald-600 text-white text-[9px] font-bold rounded-md shadow-xs">
                New
              </span>
            )}
          </div>

          <div className="flex-1 text-center sm:text-left">
            <h4 className="text-xs font-bold text-slate-900 line-clamp-1">{itemName}</h4>
            <p className="text-[11px] text-slate-500 font-mono mt-0.5">
              Category: {item.category || 'Standard'} | Brand: {item.brand === 'Proteq' ? 'Prama' : (item.brand || 'Prama')}
            </p>
            <p className="text-[11px] text-slate-600 mt-2">
              {selectedFile ? (
                <span className="text-emerald-700 font-medium">
                  Ready to upload: <strong>{selectedFile.name}</strong> ({(selectedFile.size / 1024).toFixed(1)} KB)
                </span>
              ) : currentImageUrl ? (
                <span className="text-slate-500">Currently using active catalog image.</span>
              ) : (
                <span className="text-amber-700 font-semibold">No active image assigned.</span>
              )}
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
          <button
            type="button"
            onClick={() => {
              setInputMode('upload');
              if (selectedFile) {
                const reader = new FileReader();
                reader.onload = (e) => setPreviewUrl(e.target?.result as string);
                reader.readAsDataURL(selectedFile);
              } else {
                setPreviewUrl(currentImageUrl);
              }
            }}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              inputMode === 'upload' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload File</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setInputMode('url');
              if (imageUrlInput.trim()) {
                setPreviewUrl(imageUrlInput.trim());
              } else {
                setPreviewUrl(currentImageUrl);
              }
            }}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              inputMode === 'url' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Image Web URL</span>
          </button>
        </div>

        {/* Upload File Zone or URL Input */}
        {inputMode === 'upload' ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-blue-500 bg-blue-50/50 scale-[0.99]'
                : 'border-slate-200 hover:border-blue-400 hover:bg-slate-50/80 bg-white'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/jpg"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) handleFile(e.target.files[0]);
              }}
            />

            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 mx-auto flex items-center justify-center mb-2">
              <Upload className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold text-slate-800">
              Click to select or drag & drop high-res image
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Supports PNG, JPG, or WEBP (Max 5MB). Automatically compressed and optimized.
            </p>
          </div>
        ) : (
          <div className="space-y-2 p-4 bg-white border border-slate-200 rounded-2xl">
            <label className="block text-xs font-bold text-slate-800">
              Direct Image HTTPS URL
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="https://images.unsplash.com/... or CDN link"
                value={imageUrlInput}
                onChange={(e) => {
                  setImageUrlInput(e.target.value);
                  setPreviewUrl(e.target.value);
                }}
                className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
              />
              {imageUrlInput && (
                <button
                  type="button"
                  onClick={() => {
                    setImageUrlInput('');
                    setPreviewUrl('');
                  }}
                  className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-800 border border-slate-200 rounded-xl cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <p className="text-[10px] text-slate-500">
              Paste any valid image URL. It will be saved directly into Firestore and streamed live to the Android customer app.
            </p>
          </div>
        )}

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={isUploading}
            className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isUploading || (inputMode === 'upload' ? !selectedFile : !imageUrlInput.trim())}
            className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
          >
            {isUploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{uploadStep || 'Uploading...'}</span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Deploy Image to Android</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};
