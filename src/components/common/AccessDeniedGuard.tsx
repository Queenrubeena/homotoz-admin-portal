import React from 'react';
import { ShieldAlert, ArrowLeft, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { MODULE_DISPLAY_NAMES } from '../../utils/permissionUtils';
import { PermissionModule } from '../../types';

interface AccessDeniedGuardProps {
  module: PermissionModule;
  onNavigateHome?: () => void;
  onOpenLogin?: () => void;
}

export const AccessDeniedGuard: React.FC<AccessDeniedGuardProps> = ({ module, onNavigateHome, onOpenLogin }) => {
  const { currentUser, adminProfile } = useAuth();
  const info = MODULE_DISPLAY_NAMES[module] || { label: module, description: 'Restricted administrative module' };

  return (
    <div className="min-h-[500px] flex flex-col items-center justify-center p-8 bg-slate-900/40 rounded-2xl border border-slate-800 text-center max-w-xl mx-auto my-12">
      <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-6 shadow-inner">
        <Lock className="w-8 h-8" />
      </div>

      <span className="text-xs font-semibold uppercase tracking-wider text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full mb-3">
        Access Restricted
      </span>

      <h2 className="text-2xl font-bold text-white mb-2">
        {info.label}
      </h2>

      <p className="text-slate-400 text-sm max-w-md mb-6 leading-relaxed">
        {currentUser ? (
          <>Your role <span className="font-semibold text-slate-200">({adminProfile?.role || currentUser?.role || 'Staff'})</span> does not have authorization to view or manage this section.</>
        ) : (
          <>You must be signed in with an authorized Homotoz administrator account to access this section.</>
        )}
      </p>

      <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 w-full text-left mb-6 space-y-2 text-xs">
        <div className="flex justify-between text-slate-400">
          <span>Signed in as:</span>
          <span className="text-slate-200 font-medium">{currentUser?.email || 'Not authenticated'}</span>
        </div>
        <div className="flex justify-between text-slate-400">
          <span>Required Privilege:</span>
          <span className="text-amber-300 font-medium">View permission for {info.label}</span>
        </div>
        <div className="flex justify-between text-slate-400">
          <span>Super Admin:</span>
          <span className="text-slate-400">admin@homotoz.com</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {!currentUser && onOpenLogin && (
          <button
            onClick={onOpenLogin}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors shadow-lg shadow-blue-600/20"
          >
            <Lock className="w-4 h-4" />
            Sign In as Administrator
          </button>
        )}
        {onNavigateHome && (
          <button
            onClick={onNavigateHome}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium transition-colors border border-slate-700 shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to Dashboard
          </button>
        )}
      </div>
    </div>
  );
};
