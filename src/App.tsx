import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  Download,
  Flame,
  Grid2x2,
  Heart,
  Home,
  MessageCircle,
  Search,
  ShoppingCart,
  User,
  WifiOff,
  Zap,
} from 'lucide-react';
import { BrandLogo } from './components/BrandLogo';
import { CategoryDrawer } from './components/CategoryDrawer';
import {
  CartModal,
  FavoritesModal,
  OrderModal,
  ProfileModal,
  type OrderTarget,
} from './components/Modals';
import { ProductCard } from './components/ProductCard';
import { ProductDetailView } from './components/ProductDetailView';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import type {
  CartItem,
  FavoriteItem,
  OrderRecord,
  StoreFeedResponse,
  StoreProduct,
  UserProfile,
} from './types/store';
import {
  MSG_URL,
  TOP_CATEGORY_TABS,
  WA_NUMBER,
  calcExactImageMatchScore,
  extractStrictImageSignature,
  isStrictCategoryMatch,
  normBn,
  toBanglaDigits,
} from './utils/storeHelpers';

const STORAGE_KEYS = {
  CART: 'ewr_cart_v2',
  FAV: 'ewr_fav_v2',
  USER: 'ewr_user',
  ORDERS: 'ewr_orders_v2',
  CACHE: 'ewr_products_cache_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const [products, setProducts] = useState<StoreProduct[]>(() => {
    const cached = readStorage<StoreFeedResponse | null>(STORAGE_KEYS.CACHE, null);
    return cached?.products || [];
  });
  const [loading, setLoading] = useState<boolean>(products.length === 0);
  const [fetchError, setFetchError] = useState<string>('');

  const [activeCategory, setActiveCategory] = useState<string>('সব পণ্য');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [skuQuery, setSkuQuery] = useState<string>('');
  const [visualResults, setVisualResults] = useState<StoreProduct[] | null>(null);
  const [visualSearching, setVisualSearching] = useState<boolean>(false);
  const [visibleLimit, setVisibleLimit] = useState<number>(24);

  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(null);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [favOpen, setFavOpen] = useState<boolean>(false);
  const [profileOpen, setProfileOpen] = useState<boolean>(false);
  const [orderTarget, setOrderTarget] = useState<OrderTarget | null>(null);
  const [toastMsg, setToastMsg] = useState<string>('');

  const [cart, setCart] = useState<CartItem[]>(() => readStorage<CartItem[]>(STORAGE_KEYS.CART, []));
  const [favorites, setFavorites] = useState<FavoriteItem[]>(() =>
    readStorage<FavoriteItem[]>(STORAGE_KEYS.FAV, [])
  );
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() =>
    readStorage<UserProfile | null>(STORAGE_KEYS.USER, null)
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    readStorage<OrderRecord[]>(STORAGE_KEYS.ORDERS, [])
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(''), 2000);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.FAV, JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    if (userProfile) localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userProfile));
    else localStorage.removeItem(STORAGE_KEYS.USER);
  }, [userProfile]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  }, [orders]);

  const loadProducts = useCallback(async (forceRefresh = false) => {
    try {
      setFetchError('');
      const resp = await fetch(`/api/products${forceRefresh ? '?refresh=1' : ''}`);
      if (!resp.ok) throw new Error('Network error');
      const data: StoreFeedResponse = await resp.json();
      if (Array.isArray(data.products)) {
        setProducts(data.products);
        localStorage.setItem(STORAGE_KEYS.CACHE, JSON.stringify(data));
      }
    } catch {
      setFetchError('লাইভ স্টোর থেকে পণ্য লোড করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts(false);
  }, [loadProducts]);

  // Sync URL query params (?cat=, ?q=, ?sku=, ?p=)
  useEffect(() => {
    if (products.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('cat');
    const q = params.get('q');
    const sku = params.get('sku');
    const pid = params.get('p');

    if (pid) {
      const found = products.find((p) => p.id === pid);
      if (found) setSelectedProduct(found);
    } else if (cat) {
      setActiveCategory(cat);
    } else if (q) {
      setSearchQuery(q);
    } else if (sku) {
      setSkuQuery(sku);
    }
  }, [products]);

  const favIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);

  const cartTotalCount = useMemo(
    () => cart.reduce((sum, item) => sum + (item.qty || 1), 0),
    [cart]
  );

  const filteredProducts = useMemo(() => {
    if (visualResults !== null) return visualResults;

    const skuTrim = skuQuery.trim().toUpperCase();
    if (skuTrim) {
      return products.filter(
        (p) =>
          p.sku.toUpperCase().includes(skuTrim) ||
          p.rawTitle.toUpperCase().includes(skuTrim) ||
          p.descriptionLines.some((l) => l.toUpperCase().includes(skuTrim))
      );
    }

    const qNorm = normBn(searchQuery);
    if (qNorm) {
      const words = qNorm.split(' ').filter(Boolean);
      return products.filter((p) => {
        const hay = normBn(
          `${p.rawTitle} ${p.title} ${p.categories.join(' ')} ${p.descriptionLines.join(' ')} ${p.sku}`
        );
        return words.every((w) => hay.includes(w));
      });
    }

    if (activeCategory !== 'সব পণ্য') {
      return products.filter((p) => isStrictCategoryMatch(p.categories, activeCategory));
    }

    return products;
  }, [products, visualResults, skuQuery, searchQuery, activeCategory]);

  const sectionBannerLabel = useMemo(() => {
    if (visualSearching) return 'ছবির রঙ ও ডিজাইন মিলিয়ে প্রোডাক্ট খোঁজা হচ্ছে...';
    if (visualResults !== null) {
      return `ছবির সাথে মিলে যাওয়া প্রোডাক্ট (${toBanglaDigits(visualResults.length)}টি)`;
    }
    if (skuQuery.trim()) {
      return `SKU ফলাফল: "${skuQuery.trim().toUpperCase()}" (${toBanglaDigits(filteredProducts.length)}টি)`;
    }
    if (searchQuery.trim()) {
      return `সার্চ ফলাফল: "${searchQuery.trim()}" (${toBanglaDigits(filteredProducts.length)}টি)`;
    }
    if (activeCategory !== 'সব পণ্য') {
      return `${activeCategory} (${toBanglaDigits(filteredProducts.length)}টি পণ্য)`;
    }
    return 'জনপ্রিয় ক্যাটাগরি';
  }, [
    visualSearching,
    visualResults,
    skuQuery,
    searchQuery,
    activeCategory,
    filteredProducts.length,
  ]);

  const handleSelectCategory = (cat: string) => {
    setSelectedProduct(null);
    setVisualResults(null);
    setSearchQuery('');
    setSkuQuery('');
    setActiveCategory(cat);
    setVisibleLimit(24);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetAllFilters = () => {
    setVisualResults(null);
    setSearchQuery('');
    setSkuQuery('');
    setActiveCategory('সব পণ্য');
    setVisibleLimit(24);
  };

  const handleToggleFav = (product: StoreProduct, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setFavorites((prev) => {
      const exists = prev.some((x) => x.id === product.id);
      if (exists) {
        showToast('ফেভারিট থেকে সরানো হয়েছে');
        return prev.filter((x) => x.id !== product.id);
      }
      showToast('ফেভারিটে সেভ করা হয়েছে');
      return [
        ...prev,
        {
          id: product.id,
          rawTitle: product.rawTitle,
          title: product.title,
          sku: product.sku,
          price: product.price,
          numPrice: product.numPrice,
          img: product.thumbnail || product.images[0] || '',
          excluded: false,
        },
      ];
    });
  };

  const handleAddToCart = (product: StoreProduct, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.id === product.id);
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1, excluded: false };
        return next;
      }
      return [
        ...prev,
        {
          id: product.id,
          title: product.title,
          sku: product.sku,
          price: product.price,
          numPrice: product.numPrice,
          img: product.thumbnail || product.images[0] || '',
          qty: 1,
          excluded: false,
        },
      ];
    });
    showToast('কার্টে যুক্ত করা হয়েছে');
  };

  const handleVisualSearchFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedProduct(null);
    setSearchQuery('');
    setSkuQuery('');
    setVisualSearching(true);
    setVisualResults([]);

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const dataUrl = String(ev.target?.result || '');
      const targetSig = await extractStrictImageSignature(dataUrl, true);
      if (!targetSig) {
        setVisualSearching(false);
        setVisualResults([]);
        return;
      }

      const scored: { product: StoreProduct; score: number }[] = [];
      const batchSize = 8;
      for (let i = 0; i < products.length; i += batchSize) {
        const batch = products.slice(i, i + batchSize);
        const resBatch = await Promise.all(
          batch.map(async (p) => {
            if (!p.thumbnail) return { product: p, score: 0 };
            const pSig = await extractStrictImageSignature(p.thumbnail, false);
            return { product: p, score: calcExactImageMatchScore(targetSig, pSig) };
          })
        );
        resBatch.forEach((r) => {
          if (r.score >= 64) scored.push(r);
        });
      }

      scored.sort((a, b) => b.score - a.score);
      setVisualResults(scored.slice(0, 12).map((s) => s.product));
      setVisualSearching(false);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleOrderSingle = (product: StoreProduct) => {
    setOrderTarget({
      title: product.title,
      sku: product.sku,
      price: product.price,
      img: product.thumbnail || product.images[0] || '',
      fromCart: false,
    });
  };

  const handleCheckoutCart = () => {
    const active = cart.filter((x) => !x.excluded);
    if (!active.length) return;
    const combinedTitle = active
      .map(
        (x) =>
          `${x.title}${x.sku ? ` [SKU: ${x.sku}]` : ''} (${toBanglaDigits(x.qty)}টি)`
      )
      .join(' + ');
    const combinedSkus = active
      .map((x) => x.sku)
      .filter(Boolean)
      .join(', ');
    setCartOpen(false);
    setOrderTarget({
      title: combinedTitle,
      sku: combinedSkus,
      price: '',
      img: active[0].img,
      fromCart: true,
    });
  };

  const handleCheckoutFavorites = () => {
    const active = favorites.filter((x) => !x.excluded);
    if (!active.length) return;
    const combinedTitle = active
      .map((x) => `${x.title}${x.sku ? ` [SKU: ${x.sku}]` : ''} (১টি)`)
      .join(' + ');
    const combinedSkus = active
      .map((x) => x.sku)
      .filter(Boolean)
      .join(', ');
    setFavOpen(false);
    setOrderTarget({
      title: combinedTitle,
      sku: combinedSkus,
      price: '',
      img: active[0].img,
      fromCart: false,
    });
  };

  const handleOrderCompleted = (record: OrderRecord, fromCart: boolean) => {
    setOrders((prev) => [record, ...prev].slice(0, 20));
    if (fromCart) {
      setCart((prev) => prev.filter((x) => x.excluded));
    }
  };

  const visibleProducts = filteredProducts.slice(0, visibleLimit);

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f9] text-slate-900 pb-20 md:pb-24">
      {/* Unified Sticky Top App Header with Flush-Left Brand & Top Search Bar */}
      <header className="sticky top-0 z-40 bg-gradient-to-r from-[#0f172a] to-[#1e293b] text-white border-b border-slate-800 shadow-sm">
        <div className="max-w-[1200px] mx-auto px-2.5 sm:px-4 py-2 flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-6">
          <div className="flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSelectedProduct(null);
                resetAllFilters();
              }}
              className="flex items-center gap-2 text-left min-w-0 cursor-pointer"
            >
              <BrandLogo className="w-8 h-8 sm:w-9 sm:h-9" />
              <span className="font-display text-[15px] sm:text-lg font-extrabold tracking-tight text-white whitespace-nowrap">
                EWR FASHION BD
              </span>
            </button>

            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="md:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>ইনস্টল</span>
              </button>
            )}
          </div>

          {/* Search Bar integrated into Top Header */}
          <div className="flex-1 min-w-0 flex items-center gap-2">
            <div className="flex-1 flex items-stretch bg-white rounded-lg overflow-hidden shadow-sm">
              <div className="flex-1 min-w-0 flex items-center pl-2.5">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSelectedProduct(null);
                    setVisualResults(null);
                    setSkuQuery('');
                    setSearchQuery(e.target.value);
                  }}
                  placeholder="নাম দিয়ে খুঁজুন"
                  className="w-full py-1.5 sm:py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 outline-none bg-transparent"
                />
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border-l border-slate-200 px-2.5 text-xs font-bold shrink-0 cursor-pointer whitespace-nowrap"
                title="ফটো দিয়ে খুঁজুন"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>ছবি</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleVisualSearchFile}
                className="hidden"
              />

              <div className="flex items-center gap-1 bg-slate-100 px-1.5 border-l border-slate-200 shrink-0">
                <span className="text-[10.5px] font-extrabold text-slate-800">SKU</span>
                <input
                  type="text"
                  value={skuQuery}
                  onChange={(e) => {
                    setSelectedProduct(null);
                    setVisualResults(null);
                    setSearchQuery('');
                    setSkuQuery(e.target.value);
                  }}
                  placeholder="কোড"
                  className="w-12 sm:w-16 py-1 px-1.5 border border-slate-300 rounded text-[11px] bg-white text-slate-900 uppercase outline-none font-mono-code"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedProduct(null);
                  if (searchQuery || skuQuery) setVisualResults(null);
                }}
                aria-label="খুঁজুন"
                className="bg-[#25D366] hover:bg-[#1fb858] text-white px-3 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>

            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>অ্যাপ ইনস্টল</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Promotional Campaign Banner */}
      {!selectedProduct && (
        <div className="bg-[#0f172a] px-2.5 sm:px-4 pt-2 pb-2.5 text-white">
          <div className="max-w-[1200px] mx-auto">
            <div className="relative rounded-xl overflow-hidden bg-gradient-to-r from-[#090d16] via-[#1e1b4b] to-[#7c2d12] border border-white/10 px-3.5 py-2.5 sm:px-6 sm:py-3.5 flex items-center justify-between gap-3 shadow-md">
              <div className="min-w-0 flex-1">
                <span className="inline-block bg-amber-500 text-slate-950 text-[10px] font-extrabold px-2 py-0.5 rounded mb-1">
                  প্রিমিয়াম কালেকশন ২০২৭
                </span>
                <h1 className="text-sm sm:text-xl font-extrabold text-white leading-snug">
                  নতুন ফ্যাশন ট্রেন্ড ও স্পেশাল ডিসকাউন্ট!
                </h1>
                <p className="text-[11px] sm:text-xs text-slate-200 mt-0.5 leading-relaxed">
                  সারাদেশে দ্রুত হোম ডেলিভারি ও পণ্য হাতে পেয়ে মূল্য পরিশোধের সুবিধা।
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSelectCategory('অফার')}
                className="shrink-0 inline-flex items-center gap-1.5 bg-[#25D366] hover:bg-[#1fb858] text-white px-3 py-2 sm:px-4 sm:py-2.5 rounded-lg text-[11px] sm:text-xs font-bold shadow-md cursor-pointer whitespace-nowrap"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>অফার কালেকশন দেখুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Horizontal Category Menu Bar */}
      {!selectedProduct && (
        <nav
          aria-label="ক্যাটাগরি মেনু"
          className="bg-slate-800 border-b border-slate-700 px-2 py-2 overflow-x-auto no-scrollbar"
        >
          <div className="max-w-[1200px] mx-auto flex items-center justify-start sm:justify-center gap-1.5 whitespace-nowrap">
            {TOP_CATEGORY_TABS.map((cat) => {
              const isActive = activeCategory === cat && !searchQuery && !skuQuery && visualResults === null;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleSelectCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-[#25D366] text-white'
                      : 'bg-slate-700 text-slate-100 hover:bg-slate-600'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {selectedProduct ? (
          <ProductDetailView
            product={selectedProduct}
            allProducts={products}
            isFavorite={favIds.has(selectedProduct.id)}
            favIds={favIds}
            onBack={() => setSelectedProduct(null)}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onToggleFav={handleToggleFav}
            onAddToCart={handleAddToCart}
            onOrderNow={handleOrderSingle}
          />
        ) : (
          <div className="max-w-[1200px] mx-auto px-2.5 sm:px-4 pt-3 pb-8">
            {/* Popular Categories Selector Bar */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="w-full min-h-[42px] bg-amber-500 hover:bg-amber-400 text-white rounded-lg px-3 py-2 font-extrabold text-sm flex items-center justify-center gap-2 shadow-xs mb-3 cursor-pointer transition-colors"
            >
              <span>{sectionBannerLabel}</span>
              <ChevronDown className="w-4 h-4" />
            </button>

            {fetchError && products.length === 0 ? (
              <div className="bg-white rounded-xl border border-rose-200 p-8 text-center space-y-3">
                <p className="text-sm font-bold text-rose-600">{fetchError}</p>
                <button
                  type="button"
                  onClick={() => loadProducts(true)}
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
                >
                  আবার চেষ্টা করুন
                </button>
              </div>
            ) : loading || visualSearching ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="bg-white rounded-xl border border-slate-200 overflow-hidden animate-pulse"
                  >
                    <div className="aspect-[4/4.3] bg-slate-200" />
                    <div className="p-3 space-y-2">
                      <div className="h-4 bg-slate-200 rounded w-1/2" />
                      <div className="h-4 bg-slate-200 rounded w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : visibleProducts.length === 0 ? (
              <div className="bg-white rounded-xl border border-dashed border-rose-400 p-8 text-center space-y-3">
                <p className="text-sm font-bold text-rose-600">
                  দুঃখিত, এই মুহূর্তে কোনো পণ্য পাওয়া যায়নি।
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
                >
                  সব পণ্য আবার দেখুন
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
                  {visibleProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isFavorite={favIds.has(product.id)}
                      onSelect={(p) => setSelectedProduct(p)}
                      onToggleFav={handleToggleFav}
                      onAddToCart={handleAddToCart}
                    />
                  ))}
                </div>

                {visibleLimit < filteredProducts.length && (
                  <div className="mt-6 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((prev) => prev + 24)}
                      className="min-h-[44px] px-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
                    >
                      আরও পণ্য দেখুন ({toBanglaDigits(visibleLimit)}/
                      {toBanglaDigits(filteredProducts.length)})
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </main>

      {/* Desktop Footer */}
      {!selectedProduct && (
        <footer className="bg-slate-900 text-slate-400 text-center py-4 px-4 text-xs leading-relaxed">
          <p>© ২০২৭ EWR FASHION BD - সর্বস্বত্ব সংরক্ষিত।</p>
          <p className="mt-0.5">পেমেন্ট: ক্যাশ অন ডেলিভারি | বিকাশ | নগদ | রকেট</p>
        </footer>
      )}

      {/* Floating WhatsApp & Messenger Support */}
      <div
        className={`fixed right-3 z-30 flex flex-col gap-2.5 ${
          selectedProduct ? 'bottom-20 lg:bottom-6' : 'bottom-16 lg:bottom-6'
        }`}
      >
        <a
          href={`https://wa.me/${WA_NUMBER}`}
          target="_blank"
          rel="noopener noreferrer"
          title="WhatsApp মেসেজ"
          className="w-12 h-12 rounded-full bg-[#25D366] text-white border-2 border-white shadow-lg flex items-center justify-center hover:scale-105 transition-transform"
        >
          <MessageCircle className="w-6 h-6" />
        </a>
        <a
          href={MSG_URL}
          target="_blank"
          rel="noopener noreferrer"
          title="Messenger মেসেজ"
          className="w-12 h-12 rounded-full bg-[#0084FF] text-white border-2 border-white shadow-lg flex items-center justify-center hover:scale-105 transition-transform"
        >
          <Zap className="w-6 h-6" />
        </a>
      </div>

      {/* Bottom App Tab Bar (Home view; replaced by sticky buy bar in PDP) */}
      {!selectedProduct && (
        <nav
          aria-label="অ্যাপ নেভিগেশন"
          className="fixed bottom-0 left-0 right-0 md:left-1/2 md:-translate-x-1/2 md:bottom-3 md:w-[540px] md:rounded-2xl md:border md:border-slate-200 md:shadow-xl z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 h-14 pb-safe shadow-[0_-2px_10px_rgba(0,0,0,0.06)]"
        >
          <button
            type="button"
            onClick={resetAllFilters}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer ${
              activeCategory === 'সব পণ্য' && !searchQuery && !skuQuery
                ? 'text-emerald-700'
                : 'text-slate-600'
            }`}
          >
            <Home className="w-5 h-5" />
            <span>হোম</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-slate-600 cursor-pointer"
          >
            <Grid2x2 className="w-5 h-5" />
            <span>ক্যাটাগরি</span>
          </button>

          <button
            type="button"
            onClick={() => setFavOpen(true)}
            className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-slate-600 cursor-pointer"
          >
            <div className="relative">
              <Heart className="w-5 h-5" />
              {favorites.length > 0 && (
                <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {favorites.length}
                </span>
              )}
            </div>
            <span>ফেভারিট</span>
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-slate-600 cursor-pointer"
          >
            <div className="relative">
              <ShoppingCart className="w-5 h-5" />
              {cartTotalCount > 0 && (
                <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {cartTotalCount}
                </span>
              )}
            </div>
            <span>কার্ট</span>
          </button>

          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-slate-600 cursor-pointer"
          >
            <User className="w-5 h-5" />
            <span>অ্যাকাউন্ট</span>
          </button>
        </nav>
      )}

      {/* Offline Status Toast */}
      {!isOnline && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-lg">
          <WifiOff className="w-3.5 h-3.5" />
          <span>অফলাইন মোড — সংরক্ষিত পণ্য দেখানো হচ্ছে</span>
        </div>
      )}

      {/* Feedback Toast */}
      {toastMsg && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-4 py-2 rounded-full text-xs font-bold shadow-xl">
          {toastMsg}
        </div>
      )}

      {/* Drawers & Modals */}
      <CategoryDrawer
        isOpen={drawerOpen}
        activeCategory={activeCategory}
        onClose={() => setDrawerOpen(false)}
        onSelectCategory={handleSelectCategory}
      />

      <CartModal
        isOpen={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={(idx, delta) => {
          setCart((prev) => {
            const next = [...prev];
            if (!next[idx]) return prev;
            const newQty = next[idx].qty + delta;
            if (newQty <= 0) {
              next.splice(idx, 1);
            } else {
              next[idx] = { ...next[idx], qty: newQty };
            }
            return next;
          });
        }}
        onRemove={(idx) => setCart((prev) => prev.filter((_, i) => i !== idx))}
        onToggleExclude={(idx) =>
          setCart((prev) =>
            prev.map((item, i) => (i === idx ? { ...item, excluded: !item.excluded } : item))
          )
        }
        onCheckout={handleCheckoutCart}
      />

      <FavoritesModal
        isOpen={favOpen}
        items={favorites}
        onClose={() => setFavOpen(false)}
        onRemove={(idx) => setFavorites((prev) => prev.filter((_, i) => i !== idx))}
        onToggleExclude={(idx) =>
          setFavorites((prev) =>
            prev.map((item, i) => (i === idx ? { ...item, excluded: !item.excluded } : item))
          )
        }
        onOrderSelected={handleCheckoutFavorites}
      />

      <OrderModal
        target={orderTarget}
        userProfile={userProfile}
        onClose={() => setOrderTarget(null)}
        onOrderCompleted={handleOrderCompleted}
      />

      <ProfileModal
        isOpen={profileOpen}
        userProfile={userProfile}
        orders={orders}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstallApp={install}
        onSaveProfile={(u) => setUserProfile(u)}
        onClose={() => setProfileOpen(false)}
      />
    </div>
  );
}
