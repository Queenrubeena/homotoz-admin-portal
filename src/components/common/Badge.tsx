import React from 'react';
import { OrderStatus, PaymentStatus, TechnicianStatus } from '../../types';

interface BadgeProps {
  status?: OrderStatus | PaymentStatus | TechnicianStatus | string;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral' | 'purple' | 'cyan';
  children?: React.ReactNode;
  className?: string;
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({ status, variant, children, className = '', size = 'sm' }) => {
  const content = children || status;

  let computedClass = 'bg-slate-100 text-slate-700 border-slate-200';

  if (variant) {
    switch (variant) {
      case 'primary':
        computedClass = 'bg-blue-50 text-blue-700 border-blue-200';
        break;
      case 'success':
        computedClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
        break;
      case 'warning':
        computedClass = 'bg-amber-50 text-amber-800 border-amber-200';
        break;
      case 'danger':
        computedClass = 'bg-rose-50 text-rose-700 border-rose-200';
        break;
      case 'purple':
        computedClass = 'bg-purple-50 text-purple-700 border-purple-200';
        break;
      case 'cyan':
        computedClass = 'bg-cyan-50 text-cyan-700 border-cyan-200';
        break;
      case 'neutral':
      default:
        computedClass = 'bg-slate-100 text-slate-700 border-slate-200';
        break;
    }
  } else if (status) {
    const s = String(status).toLowerCase();
    if (s === 'completed' || s === 'paid' || s === 'resolved' || s === 'active' || s === 'available') {
      computedClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    } else if (s === 'in progress' || s === 'partially paid' || s === 'busy' || s === 'urgent') {
      computedClass = 'bg-blue-50 text-blue-700 border-blue-200';
    } else if (s === 'pending' || s === 'open' || s === 'low stock' || s === 'standard') {
      computedClass = 'bg-amber-50 text-amber-800 border-amber-200';
    } else if (s === 'technician assigned' || s === 'confirmed' || s === 'assigned') {
      computedClass = 'bg-indigo-50 text-indigo-700 border-indigo-200';
    } else if (s === 'cancelled' || s === 'failed' || s === 'offline' || s === 'inactive' || s === 'blocked' || s === 'emergency' || s === 'out of stock') {
      computedClass = 'bg-rose-50 text-rose-700 border-rose-200';
    } else if (s === 'refunded' || s === 'voided') {
      computedClass = 'bg-purple-50 text-purple-700 border-purple-200';
    }
  }

  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-md border whitespace-nowrap ${sizeClasses} ${computedClass} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-75 shrink-0" />
      {content}
    </span>
  );
};
