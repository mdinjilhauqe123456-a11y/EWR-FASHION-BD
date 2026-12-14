import React, { useState } from 'react';
import { Heart, ShoppingCart, Shirt } from 'lucide-react';
import type { StoreProduct } from '../types/store';

interface ProductCardProps {
  product: StoreProduct;
  isFavorite: boolean;
  onSelect: (product: StoreProduct) => void;
  onToggleFav: (product: StoreProduct, e: React.MouseEvent) => void;
  onAddToCart: (product: StoreProduct, e: React.MouseEvent) => void;
  showQuickActions?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isFavorite,
  onSelect,
  onToggleFav,
  onAddToCart,
  showQuickActions = false,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <article className="group bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-md">
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(product)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(product);
          }
        }}
        className="flex flex-col flex-1 cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
      >
        <div className="relative w-full aspect-[4/4.3] bg-white p-1.5 flex items-center justify-center overflow-hidden">
          {!imgError && product.thumbnail ? (
            <img
              src={product.thumbnail}
              alt={product.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full rounded-lg bg-slate-100 flex flex-col items-center justify-center gap-2 text-slate-400 p-4 text-center">
              <Shirt className="w-8 h-8" />
              <span className="text-xs font-medium line-clamp-2">{product.title}</span>
            </div>
          )}
        </div>

        <div className="px-2.5 pt-2 pb-2.5 border-t border-slate-100 flex flex-col gap-1 flex-1">
          <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5 min-h-[20px] tabular-nums">
            {product.price ? (
              <>
                <span className="text-[14.5px] font-bold text-slate-900">{product.price}</span>
                {product.oldPrice && (
                  <span className="text-[11.5px] text-slate-400 line-through font-medium">
                    {product.oldPrice}
                  </span>
                )}
                {product.discount && (
                  <span className="text-[11px] font-bold text-red-600">{product.discount}</span>
                )}
              </>
            ) : (
              <span className="text-xs font-semibold text-slate-500">মূল্য জানতে ইনবক্স করুন</span>
            )}
          </div>

          <h3 className="text-[13px] sm:text-[13.5px] font-semibold text-slate-800 line-clamp-2 leading-[1.35] min-h-[2.7em]">
            {product.title}
          </h3>
        </div>
      </div>

      {showQuickActions && (
        <div className="px-2 pb-2 pt-0.5 flex gap-1.5">
          <button
            type="button"
            onClick={(e) => onToggleFav(product, e)}
            className={`flex-1 min-h-[36px] flex items-center justify-center gap-1 rounded-lg border text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap px-1.5 ${
              isFavorite
                ? 'bg-rose-600 border-rose-600 text-white'
                : 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 shrink-0 ${isFavorite ? 'fill-current' : ''}`} />
            <span>{isFavorite ? 'ফেভারিট করা' : 'ফেভারিট করুন'}</span>
          </button>

          <button
            type="button"
            onClick={(e) => onAddToCart(product, e)}
            className="flex-1 min-h-[36px] flex items-center justify-center gap-1 rounded-lg bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap px-1.5"
          >
            <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
            <span>কার্টে যোগ করুন</span>
          </button>
        </div>
      )}
    </article>
  );
};
