import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Heart, ShoppingCart, Shirt, PackageCheck } from 'lucide-react';
import type { StoreProduct } from '../types/store';
import { toBanglaDigits } from '../utils/storeHelpers';
import { ProductCard } from './ProductCard';

interface ProductDetailViewProps {
  product: StoreProduct;
  allProducts: StoreProduct[];
  isFavorite: boolean;
  favIds: Set<string>;
  onBack: () => void;
  onSelectProduct: (p: StoreProduct) => void;
  onToggleFav: (p: StoreProduct, e?: React.MouseEvent) => void;
  onAddToCart: (p: StoreProduct, e?: React.MouseEvent) => void;
  onOrderNow: (p: StoreProduct) => void;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  allProducts,
  isFavorite,
  favIds,
  onBack,
  onSelectProduct,
  onToggleFav,
  onAddToCart,
  onOrderNow,
}) => {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [visibleRelatedCount, setVisibleRelatedCount] = useState(12);
  const [imgFailed, setImgFailed] = useState(false);

  const gallery = useMemo(() => {
    const list = product.images.length > 0 ? product.images : product.thumbnail ? [product.thumbnail] : [];
    return list;
  }, [product]);

  useEffect(() => {
    setActiveImageIdx(0);
    setVisibleRelatedCount(12);
    setImgFailed(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product.id]);

  const { samePriceProducts, relatedFeed } = useMemo(() => {
    const others = allProducts.filter((p) => p.id !== product.id);
    const samePrice = product.numPrice
      ? others.filter((p) => p.numPrice === product.numPrice)
      : [];
    const rest = others.filter((p) => !samePrice.includes(p));
    return {
      samePriceProducts: samePrice,
      relatedFeed: [...samePrice, ...rest],
    };
  }, [allProducts, product]);

  useEffect(() => {
    const handleScroll = () => {
      if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 400) {
        setVisibleRelatedCount((prev) => Math.min(prev + 12, relatedFeed.length));
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [relatedFeed.length]);

  const currentImage = gallery[activeImageIdx] || '';

  return (
    <div className="max-w-[1100px] mx-auto px-3 sm:px-5 pt-3 pb-28">
      <div className="mb-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-800 text-xs sm:text-sm font-bold hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>সব পণ্যে ফিরে যান</span>
        </button>

        {product.sku && (
          <span className="font-mono-code text-xs font-bold text-slate-700 bg-slate-200/80 px-2.5 py-1.5 rounded-md">
            SKU: {product.sku}
          </span>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-2 lg:items-stretch">
          {/* Left Gallery */}
          <div className="p-3 sm:p-5 bg-white border-b lg:border-b-0 lg:border-r border-slate-100 flex flex-col gap-3">
            <div className="w-full aspect-square max-h-[440px] bg-slate-50/70 rounded-xl border border-slate-100 flex items-center justify-center p-3 overflow-hidden">
              {!imgFailed && currentImage ? (
                <img
                  src={currentImage}
                  alt={product.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-slate-400">
                  <Shirt className="w-12 h-12" />
                  <span className="text-sm font-medium">{product.title}</span>
                </div>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveImageIdx(idx);
                      setImgFailed(false);
                    }}
                    className={`w-16 h-16 shrink-0 rounded-lg border-2 p-1 bg-white overflow-hidden cursor-pointer transition-colors ${
                      idx === activeImageIdx
                        ? 'border-amber-500'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.title} ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Purchase Module */}
          <div className="p-4 sm:p-6 flex flex-col justify-between gap-5">
            <div>
              {product.categories.length > 0 && (
                <div className="text-xs font-medium text-slate-500 mb-2">
                  {product.categories.join(' · ')}
                </div>
              )}

              <h1 className="text-lg sm:text-2xl font-bold text-slate-900 leading-snug">
                {product.title}
              </h1>

              <div className="mt-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-baseline flex-wrap gap-2.5 tabular-nums">
                  {product.price ? (
                    <>
                      <span className="text-2xl font-extrabold text-slate-900">
                        {product.price}
                      </span>
                      {product.oldPrice && (
                        <span className="text-sm text-slate-400 line-through font-semibold">
                          {product.oldPrice}
                        </span>
                      )}
                      {product.discount && (
                        <span className="text-xs font-bold text-red-600">{product.discount}</span>
                      )}
                    </>
                  ) : (
                    <span className="text-base font-bold text-slate-600">
                      মূল্য জানতে ইনবক্স করুন
                    </span>
                  )}
                </div>

                {product.stock && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <PackageCheck className="w-4 h-4" />
                    মজুত আছে ({product.stock})
                  </span>
                )}
              </div>

              {/* Clean Product Description */}
              <div className="mt-4 space-y-1.5 text-sm text-slate-700 leading-relaxed">
                {product.descriptionLines.length > 0 ? (
                  product.descriptionLines.map((line, i) => <p key={i}>{line}</p>)
                ) : (
                  <p>
                    প্রিমিয়াম কোয়ালিটি ফেব্রিক ও নিখুঁত ফিনিশিং। সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা।
                  </p>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 gap-2.5 text-xs text-slate-600">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                  <div className="font-bold text-slate-900">ঢাকার ভিতরে ডেলিভারি</div>
                  <div className="mt-0.5 tabular-nums">৮০ টাকা (১-২ দিন)</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                  <div className="font-bold text-slate-900">ঢাকার বাইরে ডেলিভারি</div>
                  <div className="mt-0.5 tabular-nums">১৩০ টাকা (২-৪ দিন)</div>
                </div>
              </div>
            </div>

            {/* Desktop inline CTAs */}
            <div className="hidden lg:flex items-center gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={(e) => onToggleFav(product, e)}
                className={`min-h-[46px] px-4 rounded-xl border font-bold text-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  isFavorite
                    ? 'bg-rose-600 border-rose-600 text-white'
                    : 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                <span>{isFavorite ? 'ফেভারিট করা হয়েছে' : 'ফেভারিট'}</span>
              </button>

              <button
                type="button"
                onClick={(e) => onAddToCart(product, e)}
                className="flex-1 min-h-[46px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>কার্টে যোগ করুন</span>
              </button>

              <button
                type="button"
                onClick={() => onOrderNow(product)}
                className="flex-1 min-h-[46px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>অর্ডার করুন</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Same Price & Related Collection */}
      {relatedFeed.length > 0 && (
        <section className="mt-6">
          <div className="bg-amber-500 text-white text-center py-2.5 px-4 rounded-xl font-bold text-sm mb-3 shadow-xs">
            {samePriceProducts.length > 0 && product.numPrice
              ? `৳${toBanglaDigits(product.numPrice)} দামের প্রোডাক্ট (${toBanglaDigits(samePriceProducts.length)}টি) ও অন্যান্য কালেকশন`
              : `আরও প্রোডাক্ট কালেকশন (${toBanglaDigits(relatedFeed.length)}টি)`}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
            {relatedFeed.slice(0, visibleRelatedCount).map((rel) => (
              <ProductCard
                key={rel.id}
                product={rel}
                isFavorite={favIds.has(rel.id)}
                onSelect={onSelectProduct}
                onToggleFav={(p, e) => onToggleFav(p, e)}
                onAddToCart={(p, e) => onAddToCart(p, e)}
                showQuickActions={true}
              />
            ))}
          </div>

          {visibleRelatedCount < relatedFeed.length && (
            <div className="text-center py-4 text-xs font-semibold text-slate-500">
              আরও প্রোডাক্ট দেখতে নিচে স্ক্রল করুন ({toBanglaDigits(visibleRelatedCount)}/
              {toBanglaDigits(relatedFeed.length)})
            </div>
          )}
        </section>
      )}

      {/* Mobile Sticky Bottom Purchase Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2.5 py-2 pb-safe flex items-center gap-1.5 shadow-[0_-4px_16px_rgba(0,0,0,0.08)]">
        <button
          type="button"
          onClick={(e) => onToggleFav(product, e)}
          className={`flex-1 min-h-[44px] rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1 px-2 cursor-pointer whitespace-nowrap ${
            isFavorite
              ? 'bg-rose-600 border-rose-600 text-white'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <Heart className={`w-4 h-4 shrink-0 ${isFavorite ? 'fill-current' : ''}`} />
          <span>{isFavorite ? 'ফেভারিট' : 'সেভ করুন'}</span>
        </button>

        <button
          type="button"
          onClick={(e) => onAddToCart(product, e)}
          className="flex-[1.2] min-h-[44px] rounded-xl bg-amber-500 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1 px-2 cursor-pointer whitespace-nowrap"
        >
          <ShoppingCart className="w-4 h-4 shrink-0" />
          <span>কার্টে যোগ</span>
        </button>

        <button
          type="button"
          onClick={() => onOrderNow(product)}
          className="flex-[1.2] min-h-[44px] rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1 px-2 cursor-pointer whitespace-nowrap"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>অর্ডার করুন</span>
        </button>
      </div>
    </div>
  );
};
