import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  ExternalLink,
  Heart,
  LogOut,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
  Square,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react';
import type { CartItem, FavoriteItem, OrderRecord, UserProfile } from '../types/store';
import { PAY_NUMS, WA_NUMBER, copyTextSafe, toBanglaDigits } from '../utils/storeHelpers';

/* ==================== CART MODAL ==================== */
interface CartModalProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (index: number, delta: number) => void;
  onRemove: (index: number) => void;
  onToggleExclude: (index: number) => void;
  onCheckout: () => void;
}

export const CartModal: React.FC<CartModalProps> = ({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onToggleExclude,
  onCheckout,
}) => {
  if (!isOpen) return null;

  const activeItems = items.filter((x) => !x.excluded);
  const subtotal = activeItems.reduce(
    (sum, item) => sum + (item.numPrice || 0) * (item.qty || 1),
    0
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="শপিং কার্ট"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-2.5" />
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-emerald-600" />
            <h3 className="text-[15px] font-bold text-slate-900">আপনার শপিং কার্ট</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-2 divide-y divide-slate-100">
          {items.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              আপনার কার্টে এখনো কোনো পণ্য নেই।
            </div>
          ) : (
            items.map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className={`py-3 flex items-center gap-3 ${item.excluded ? 'opacity-50' : ''}`}
              >
                <img
                  src={item.img}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 object-contain rounded-lg border border-slate-200 bg-white shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">{item.title}</div>
                  <div className="text-xs font-bold text-red-600 mt-0.5 tabular-nums">
                    {item.price || 'ইনবক্স করুন'}
                    {item.sku ? ` · SKU: ${item.sku}` : ''}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(idx, -1)}
                        className="w-7 h-7 flex items-center justify-center bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
                        aria-label="কমান"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2 text-xs font-bold tabular-nums">
                        {toBanglaDigits(item.qty)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(idx, 1)}
                        className="w-7 h-7 flex items-center justify-center bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
                        aria-label="বাড়ান"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleExclude(idx)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${
                      item.excluded
                        ? 'bg-slate-100 border-slate-300 text-slate-600'
                        : 'bg-emerald-50 border-emerald-500 text-emerald-700'
                    }`}
                  >
                    {item.excluded ? (
                      <Square className="w-3.5 h-3.5" />
                    ) : (
                      <CheckSquare className="w-3.5 h-3.5" />
                    )}
                    <span>{item.excluded ? 'বাদ আছে' : 'রাখুন'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(idx)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-rose-50 text-rose-600 text-[11px] font-bold hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>মুছুন</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-4 border-t border-slate-200 bg-slate-50 pb-safe">
            {activeItems.length > 0 ? (
              <>
                {subtotal > 0 && (
                  <div className="flex items-center justify-between text-sm font-bold text-slate-800 mb-2.5 tabular-nums">
                    <span>মোট পণ্যের মূল্য ({toBanglaDigits(activeItems.length)}টি)</span>
                    <span className="text-base text-slate-900">৳{toBanglaDigits(subtotal)}</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={onCheckout}
                  className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer transition-colors"
                >
                  সিলেক্ট করা পণ্য অর্ডার করুন ({toBanglaDigits(activeItems.length)}টি)
                </button>
              </>
            ) : (
              <div className="text-center text-xs font-bold text-red-600 py-2">
                অর্ডার করতে অন্তত ১টি পণ্যে টিক রাখুন।
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== FAVORITES MODAL ==================== */
interface FavoritesModalProps {
  isOpen: boolean;
  items: FavoriteItem[];
  onClose: () => void;
  onRemove: (index: number) => void;
  onToggleExclude: (index: number) => void;
  onOrderSelected: () => void;
}

export const FavoritesModal: React.FC<FavoritesModalProps> = ({
  isOpen,
  items,
  onClose,
  onRemove,
  onToggleExclude,
  onOrderSelected,
}) => {
  if (!isOpen) return null;
  const activeItems = items.filter((x) => !x.excluded);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="আমার ফেভারিট পণ্য"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-2.5" />
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-rose-600 fill-current" />
            <h3 className="text-[15px] font-bold text-slate-900">আমার ফেভারিট পণ্য</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-2 divide-y divide-slate-100">
          {items.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              আপনার ফেভারিট তালিকায় এখনো কোনো পণ্য নেই।
            </div>
          ) : (
            items.map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className={`py-3 flex items-center gap-3 ${item.excluded ? 'opacity-50' : ''}`}
              >
                <img
                  src={item.img}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 object-contain rounded-lg border border-slate-200 bg-white shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">{item.title}</div>
                  <div className="text-xs font-bold text-red-600 mt-0.5 tabular-nums">
                    {item.price || 'ইনবক্স করুন'}
                    {item.sku ? ` · SKU: ${item.sku}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleExclude(idx)}
                    className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md border text-[11px] font-bold cursor-pointer ${
                      item.excluded
                        ? 'bg-slate-100 border-slate-300 text-slate-600'
                        : 'bg-emerald-50 border-emerald-500 text-emerald-700'
                    }`}
                  >
                    {item.excluded ? (
                      <Square className="w-3.5 h-3.5" />
                    ) : (
                      <CheckSquare className="w-3.5 h-3.5" />
                    )}
                    <span>{item.excluded ? 'বাদ' : 'রাখুন'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(idx)}
                    className="px-2 py-1.5 rounded-md bg-rose-50 text-rose-600 text-[11px] font-bold hover:bg-rose-100 cursor-pointer"
                  >
                    মুছুন
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-4 border-t border-slate-200 bg-slate-50 pb-safe">
            {activeItems.length > 0 ? (
              <button
                type="button"
                onClick={onOrderSelected}
                className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
              >
                সিলেক্ট করা পণ্য অর্ডার করুন ({toBanglaDigits(activeItems.length)}টি)
              </button>
            ) : (
              <div className="text-center text-xs font-bold text-red-600 py-2">
                অর্ডার করতে অন্তত ১টি পণ্যে টিক রাখুন।
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== 2-STEP ORDER MODAL ==================== */
export interface OrderTarget {
  title: string;
  sku: string;
  price: string;
  img: string;
  fromCart: boolean;
}

interface OrderModalProps {
  target: OrderTarget | null;
  userProfile: UserProfile | null;
  onClose: () => void;
  onOrderCompleted: (record: OrderRecord, fromCart: boolean) => void;
}

export const OrderModal: React.FC<OrderModalProps> = ({
  target,
  userProfile,
  onClose,
  onOrderCompleted,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [size, setSize] = useState('');
  const [area, setArea] = useState<'ঢাকার ভিতরে' | 'ঢাকার বাইরে'>('ঢাকার ভিতরে');
  const [charge, setCharge] = useState<80 | 130>(80);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [method, setMethod] = useState<'bKash' | 'Nagad' | 'Rocket'>('bKash');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedNum, setCopiedNum] = useState(false);
  const [waUrl, setWaUrl] = useState('');

  useEffect(() => {
    if (target) {
      setStep(1);
      setSize('');
      setArea('ঢাকার ভিতরে');
      setCharge(80);
      setMethod('bKash');
      setSenderNumber('');
      setTrxId('');
      setErrorMsg('');
      setCustName(userProfile?.name || '');
      setCustPhone(userProfile?.phone || '');
      setCustAddress(userProfile?.address || '');
    }
  }, [target, userProfile]);

  if (!target) return null;

  const handleGoStep2 = () => {
    setErrorMsg('');
    if (!size) {
      setErrorMsg('অনুগ্রহ করে আপনার সাইজ (M, L, XL, XXL বা Free) বেছে নিন।');
      return;
    }
    if (!custName.trim() || !custPhone.trim() || !custAddress.trim()) {
      setErrorMsg('অনুগ্রহ করে আপনার পূর্ণ নাম, মোবাইল নম্বর এবং ঠিকানা লিখুন।');
      return;
    }
    setStep(2);
  };

  const finalizeOrder = (paymentType: 'ADVANCE' | 'COD') => {
    setErrorMsg('');
    if (paymentType === 'ADVANCE' && (!senderNumber.trim() || !trxId.trim())) {
      setErrorMsg('যে নম্বর থেকে টাকা পাঠিয়েছেন এবং Transaction ID (TrxID) লিখুন।');
      return;
    }

    const msgLines = [
      paymentType === 'ADVANCE'
        ? 'নতুন অর্ডার (অগ্রিম ডেলিভারি চার্জ):'
        : 'নতুন অর্ডার (ক্যাশ অন ডেলিভারি):',
      `পণ্য: ${target.title}`,
      ...(target.sku ? [`SKU কোড: ${target.sku}`] : []),
      ...(target.price ? [`মূল্য: ${target.price}`] : []),
      `সাইজ: ${size}`,
      `এলাকা: ${area} (${charge}৳)`,
      `নাম: ${custName.trim()}`,
      `মোবাইল: ${custPhone.trim()}`,
      `ঠিকানা: ${custAddress.trim()}`,
    ];

    if (paymentType === 'ADVANCE') {
      msgLines.push(`পেমেন্ট মাধ্যম: ${method}`);
      msgLines.push(`প্রেরক নম্বর: ${senderNumber.trim()}`);
      msgLines.push(`TrxID: ${trxId.trim()}`);
    } else {
      msgLines.push('পেমেন্ট: ক্যাশ অন ডেলিভারি');
    }

    const msg = msgLines.join('\n');
    copyTextSafe(msg);

    const record: OrderRecord = {
      id: `EWR-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toISOString(),
      productTitle: target.title,
      sku: target.sku,
      price: target.price,
      size,
      area,
      charge,
      paymentType,
      ...(paymentType === 'ADVANCE'
        ? { method, senderNumber: senderNumber.trim(), trxId: trxId.trim() }
        : {}),
      customerName: custName.trim(),
      customerPhone: custPhone.trim(),
      customerAddress: custAddress.trim(),
    };

    const directWa = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
    setWaUrl(directWa);
    onOrderCompleted(record, target.fromCart);
    setStep(3);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="অর্ডার ফর্ম"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto p-4 sm:p-5 pb-safe">
        <div className="flex items-start gap-3 pb-3 border-b border-slate-200 relative pr-8">
          <img
            src={target.img}
            alt={target.title}
            referrerPolicy="no-referrer"
            className="w-14 h-14 object-contain rounded-lg border border-slate-200 shrink-0"
          />
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug">
              {target.title}
            </h3>
            {target.price && (
              <div className="text-xs font-bold text-red-600 mt-0.5 tabular-nums">
                মূল্য: {target.price}
              </div>
            )}
            {target.sku && (
              <div className="text-[11px] font-bold text-blue-700 font-mono-code">
                SKU কোড: {target.sku}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="absolute top-0 right-0 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="mt-3 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
            {errorMsg}
          </div>
        )}

        {step === 1 && (
          <div className="mt-3 space-y-3">
            <div>
              <div className="text-xs font-bold text-slate-800 mb-1.5">
                ১. আপনার সাইজ বেছে নিন:
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {['M', 'L', 'XL', 'XXL', 'Free'].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSize(sz)}
                    className={`min-h-[40px] rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                      size === sz
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {size === sz ? `✓ ${sz}` : sz}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-slate-800 mb-1.5">
                ২. ডেলিভারি এলাকা বেছে নিন:
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setArea('ঢাকার ভিতরে');
                    setCharge(80);
                  }}
                  className={`min-h-[42px] px-2 rounded-lg border text-xs font-bold cursor-pointer ${
                    area === 'ঢাকার ভিতরে'
                      ? 'bg-blue-50 border-blue-600 text-blue-800'
                      : 'bg-white border-slate-300 text-slate-700'
                  }`}
                >
                  {area === 'ঢাকার ভিতরে' ? '✓ ' : ''}ঢাকার ভিতরে (৮০৳)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setArea('ঢাকার বাইরে');
                    setCharge(130);
                  }}
                  className={`min-h-[42px] px-2 rounded-lg border text-xs font-bold cursor-pointer ${
                    area === 'ঢাকার বাইরে'
                      ? 'bg-blue-50 border-blue-600 text-blue-800'
                      : 'bg-white border-slate-300 text-slate-700'
                  }`}
                >
                  {area === 'ঢাকার বাইরে' ? '✓ ' : ''}ঢাকার বাইরে (১৩০৳)
                </button>
              </div>
              <div className="mt-2 py-2 px-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold text-center tabular-nums">
                ডেলিভারি চার্জ: {charge === 80 ? '৮০' : '১৩০'} টাকা
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-800">৩. ডেলিভারি ঠিকানা দিন:</div>
              <input
                type="text"
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
                placeholder="আপনার পূর্ণ নাম লিখুন"
                className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-emerald-600"
              />
              <input
                type="tel"
                value={custPhone}
                onChange={(e) => setCustPhone(e.target.value)}
                placeholder="মোবাইল নম্বর (যেমন: 017XXXXXXXX)"
                className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-emerald-600"
              />
              <input
                type="text"
                value={custAddress}
                onChange={(e) => setCustAddress(e.target.value)}
                placeholder="সম্পূর্ণ ঠিকানা (জেলা, থানা, বাসা/রোড)"
                className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-emerald-600"
              />
            </div>

            <button
              type="button"
              onClick={handleGoStep2}
              className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
            >
              এগিয়ে যান
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="mt-3 space-y-3">
            <div className="text-xs font-bold text-slate-800">
              ডেলিভারি চার্জ পরিশোধের মাধ্যম বেছে নিন:
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['bKash', 'Nagad', 'Rocket'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`min-h-[42px] rounded-lg border text-xs font-bold cursor-pointer ${
                    method === m
                      ? m === 'bKash'
                        ? 'border-pink-600 bg-pink-50 text-pink-700'
                        : m === 'Nagad'
                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                        : 'border-purple-600 bg-purple-50 text-purple-700'
                      : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  {m === 'bKash' ? 'বিকাশ' : m === 'Nagad' ? 'নগদ' : 'রকেট'}
                </button>
              ))}
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-400 text-xs leading-relaxed text-slate-700">
              <p>
                <strong>ধাপ ১:</strong> আপনার <strong>{method}</strong> অ্যাপ থেকে নিচের নম্বরে{' '}
                <strong className="text-red-600">
                  {charge === 80 ? '৮০' : '১৩০'} টাকা
                </strong>{' '}
                <strong>&quot;Send Money&quot;</strong> করুন:
              </p>
              <div className="my-2 flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-200">
                <span className="font-mono-code font-bold text-sm text-slate-900">
                  {PAY_NUMS[method]}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    copyTextSafe(PAY_NUMS[method]);
                    setCopiedNum(true);
                    setTimeout(() => setCopiedNum(false), 1800);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 text-white text-[11px] font-bold cursor-pointer"
                >
                  {copiedNum ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedNum ? 'কপি হয়েছে' : 'কপি করুন'}</span>
                </button>
              </div>
              <p>
                <strong>ধাপ ২:</strong> প্রেরক নম্বর এবং <strong>TrxID</strong> নিচে দিয়ে অর্ডার
                সাবমিট করুন অথবা ক্যাশ অন ডেলিভারিতে অর্ডার করুন।
              </p>
            </div>

            <input
              type="tel"
              value={senderNumber}
              onChange={(e) => setSenderNumber(e.target.value)}
              placeholder="যে নম্বর থেকে টাকা পাঠিয়েছেন (যেমন: 017XXXXXXXX)"
              className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-emerald-600"
            />
            <input
              type="text"
              value={trxId}
              onChange={(e) => setTrxId(e.target.value)}
              placeholder="ট্রানজেকশন আইডি (TrxID) লিখুন"
              className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-emerald-600"
            />

            <button
              type="button"
              onClick={() => finalizeOrder('ADVANCE')}
              className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
            >
              অর্ডার সাবমিট করুন (অগ্রিম চার্জ)
            </button>

            <button
              type="button"
              onClick={() => finalizeOrder('COD')}
              className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Truck className="w-4 h-4" />
              <span>ক্যাশ অন ডেলিভারি (পেমেন্ট ছাড়া অর্ডার)</span>
            </button>

            <button
              type="button"
              onClick={() => setStep(1)}
              className="w-full min-h-[40px] rounded-xl bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
            >
              পেছনে যান
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="mt-4 text-center space-y-3 py-2">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <Check className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-slate-900">আপনার অর্ডার তৈরি হয়েছে!</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              অর্ডার তথ্য কপি করা হয়েছে এবং আপনার অ্যাকাউন্টে সংরক্ষিত হয়েছে। নিচের বাটনে ক্লিক করে
              সরাসরি WhatsApp-এ অর্ডার কনফার্ম করুন।
            </p>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[46px] rounded-xl bg-[#25D366] hover:bg-[#1fb858] text-white font-bold text-sm inline-flex items-center justify-center gap-2"
            >
              <span>WhatsApp-এ অর্ডার পাঠান</span>
              <ExternalLink className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[40px] rounded-xl bg-slate-100 text-slate-800 font-bold text-xs cursor-pointer"
            >
              শপিং চালিয়ে যান
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== PROFILE, ORDERS & PLAY STORE MODAL ==================== */
interface ProfileModalProps {
  isOpen: boolean;
  userProfile: UserProfile | null;
  orders: OrderRecord[];
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallApp: () => Promise<boolean>;
  onSaveProfile: (u: UserProfile | null) => void;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  userProfile,
  orders,
  isInstallable,
  isInstalled,
  isIOS,
  onInstallApp,
  onSaveProfile,
  onClose,
}) => {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [err, setErr] = useState('');
  const [showPlayGuide, setShowPlayGuide] = useState(false);

  useEffect(() => {
    setErr('');
    if (!userProfile) {
      setPhone('');
      setName('');
      setAddress('');
    }
  }, [userProfile, isOpen]);

  if (!isOpen) return null;

  const handleLogin = () => {
    setErr('');
    if (!/^01[3-9]\d{8}$/.test(phone.trim())) {
      setErr('সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)');
      return;
    }
    if (!name.trim() || !address.trim()) {
      setErr('আপনার পূর্ণ নাম এবং সম্পূর্ণ ঠিকানা লিখুন।');
      return;
    }
    onSaveProfile({
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      loginType: 'Mobile Account',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="কাস্টমার অ্যাকাউন্ট"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-5 pb-safe">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-amber-600" />
            <h3 className="text-[15px] font-bold text-slate-900">কাস্টমার অ্যাকাউন্ট ও অ্যাপ</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 space-y-4">
          {userProfile ? (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs sm:text-sm">
              <div className="font-bold text-emerald-700">লগইন করা প্রোফাইল</div>
              <div>
                <strong>নাম:</strong> {userProfile.name}
              </div>
              <div>
                <strong>মোবাইল:</strong> {userProfile.phone}
              </div>
              <div>
                <strong>ঠিকানা:</strong> {userProfile.address}
              </div>
              <button
                type="button"
                onClick={() => onSaveProfile(null)}
                className="mt-2 w-full min-h-[38px] rounded-lg bg-rose-50 text-rose-700 font-bold text-xs inline-flex items-center justify-center gap-1.5 hover:bg-rose-100 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>লগআউট করুন</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-600 leading-relaxed">
                দ্রুত অর্ডার করতে আপনার মোবাইল নম্বর, নাম এবং ঠিকানা দিয়ে প্রোফাইল সেভ করুন।
              </p>
              {err && (
                <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                  {err}
                </div>
              )}
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="মোবাইল নম্বর (যেমন: 017XXXXXXXX)"
                className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-emerald-600"
              />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="আপনার পূর্ণ নাম লিখুন"
                className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-emerald-600"
              />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="সম্পূর্ণ ঠিকানা (জেলা, থানা, বাসা/রোড)"
                className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 text-sm outline-none focus:border-emerald-600"
              />
              <button
                type="button"
                onClick={handleLogin}
                className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
              >
                লগইন / অ্যাকাউন্ট খুলুন
              </button>
            </div>
          )}

          {orders.length > 0 && (
            <div>
              <div className="text-xs font-bold text-slate-800 mb-2">
                সাম্প্রতিক অর্ডার ({toBanglaDigits(orders.length)}টি)
              </div>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                  >
                    <div className="flex items-center justify-between font-bold text-slate-900">
                      <span className="truncate pr-2">{ord.productTitle}</span>
                      <span className="font-mono-code text-[11px] text-emerald-700 shrink-0">
                        {ord.id}
                      </span>
                    </div>
                    <div className="text-slate-600 mt-0.5 tabular-nums">
                      সাইজ: {ord.size} · {ord.area} ·{' '}
                      {ord.paymentType === 'COD' ? 'ক্যাশ অন ডেলিভারি' : ord.method}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* App Install & Google Play Store TWA Section */}
          <div className="pt-3 border-t border-slate-200 space-y-2.5">
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={onInstallApp}
                className="w-full min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-amber-400" />
                <span>মোবাইলে অ্যাপ ইনস্টল করুন</span>
              </button>
            )}

            {!isInstalled && isIOS && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                <strong>iPhone / iPad-এ ইনস্টল:</strong> Safari-এর <strong>Share</strong> বাটনে ট্যাপ
                করে <strong>Add to Home Screen</strong> সিলেক্ট করুন।
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowPlayGuide((prev) => !prev)}
              className="w-full min-h-[42px] rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              <span>গুগল প্লে স্টোরে আপলোড করার গাইড</span>
            </button>

            {showPlayGuide && (
              <div className="p-3.5 rounded-xl bg-slate-900 text-slate-100 text-xs leading-relaxed space-y-2">
                <div className="font-bold text-amber-400">
                  Play Store (Android App Bundle / AAB) গাইড
                </div>
                <p>
                  এই অ্যাপটি সম্পূর্ণ <strong>PWA ও TWA (Trusted Web Activity)</strong> উপযোগী
                  হিসেবে তৈরি (Manifest, 192px/512px/Maskable আইকন, Service Worker এবং{' '}
                  <code className="text-amber-300">/.well-known/assetlinks.json</code> যুক্ত আছে)।
                </p>
                <ol className="list-decimal list-inside space-y-1 text-slate-200">
                  <li>অ্যাপটি AI Studio থেকে Publish করে আপনার লাইভ URL নিন।</li>
                  <li>
                    <strong>pwabuilder.com</strong>-এ গিয়ে লাইভ URL দিন এবং{' '}
                    <strong>Android Package (.aab)</strong> ডাউনলোড করুন।
                  </li>
                  <li>
                    Play Console-এ <strong>.aab</strong> ফাইল আপলোড করে অ্যাপ পাবলিশ করুন।
                  </li>
                </ol>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
