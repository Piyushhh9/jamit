import React from 'react';
import { CheckCircle2, Sparkles, X } from 'lucide-react';

export default function Toast({ toast, onClose }) {
  if (!toast) return null;

  return (
    <div className="fixed top-24 right-6 z-50 animate-in fade-in slide-in-from-top-4 duration-300">
      <div className="glass-modal rounded-2xl p-4 border border-[#dfa06e]/40 shadow-2xl shadow-black/80 flex items-center gap-3 text-left max-w-sm">
        <div className="w-9 h-9 rounded-full bg-[#dfa06e] text-[#090807] flex items-center justify-center shrink-0 shadow-md">
          <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-xs font-bold text-[#f6f2ec] truncate">{toast.title || 'Action Completed'}</h4>
          <p className="text-[11px] text-[#b5aba0] truncate">{toast.message}</p>
        </div>
        <button
          onClick={onClose}
          className="text-[#787067] hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
