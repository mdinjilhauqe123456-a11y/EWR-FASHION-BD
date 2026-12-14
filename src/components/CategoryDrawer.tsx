import React from 'react';
import {
  FolderOpen,
  Home,
  Shirt,
  ShoppingBag,
  Sparkles,
  Footprints,
  Plug,
  Utensils,
  X,
} from 'lucide-react';
import { DRAWER_CATEGORIES } from '../utils/storeHelpers';

interface CategoryDrawerProps {
  isOpen: boolean;
  activeCategory: string;
  onClose: () => void;
  onSelectCategory: (cat: string) => void;
}

const getCategoryIcon = (iconKey: string) => {
  switch (iconKey) {
    case 'home':
      return <Home className="w-4 h-4 text-amber-600" />;
    case 'shoe':
      return <Footprints className="w-4 h-4 text-sky-600" />;
    case 'bag':
      return <ShoppingBag className="w-4 h-4 text-rose-600" />;
    case 'gadget':
      return <Plug className="w-4 h-4 text-indigo-600" />;
    case 'kitchen':
      return <Utensils className="w-4 h-4 text-emerald-600" />;
    case 'dress':
    case 'saree':
      return <Sparkles className="w-4 h-4 text-pink-600" />;
    default:
      return <Shirt className="w-4 h-4 text-slate-700" />;
  }
};

export const CategoryDrawer: React.FC<CategoryDrawerProps> = ({
  isOpen,
  activeCategory,
  onClose,
  onSelectCategory,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="জনপ্রিয় ক্যাটাগরি"
    >
      <div className="w-[290px] max-w-[84vw] bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-left duration-200">
        <div className="flex items-center justify-between px-4 py-3.5 border-b-2 border-amber-500 bg-slate-900 text-white">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-5 h-5 text-amber-400" />
            <span className="text-[15px] font-bold tracking-tight">জনপ্রিয় ক্যাটাগরি</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
            aria-label="বন্ধ করুন"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {DRAWER_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  onSelectCategory(cat.id);
                  onClose();
                }}
                className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-left text-[13.5px] font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                    : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                }`}
              >
                <span className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                  {getCategoryIcon(cat.icon)}
                </span>
                <span className="truncate">{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
