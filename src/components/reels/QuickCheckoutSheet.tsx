import { useEffect, useMemo, useState } from 'react';
import { X, Minus, Plus, MapPin, Phone, User, Check, Loader2, Truck, Home, Package, ShieldCheck } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { createOrder } from '@/lib/db';
import { WILAYAS } from '@/lib/wilayas';
import { formatPrice } from '@/lib/formatters';
import type { Product } from '@/lib/types';

interface QuickCheckoutSheetProps {
  product: Product;
  onClose: () => void;
}

export function QuickCheckoutSheet({ product, onClose }: QuickCheckoutSheetProps) {
  const { showToast } = useToast();
  const [quantity, setQuantity] = useState(1);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [wilaya, setWilaya] = useState('');
  const [commune, setCommune] = useState('');
  const [deliveryType, setDeliveryType] = useState<'home' | 'desk'>('home');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const selectedWilaya = useMemo(() => WILAYAS.find((w) => w.name === wilaya), [wilaya]);
  const deliveryFee = selectedWilaya ? (deliveryType === 'home' ? selectedWilaya.homeFee : selectedWilaya.deskFee) : 0;
  const subtotal = Number(product.price) * quantity;
  const total = subtotal + deliveryFee;

  const maxQty = Math.max(1, product.stock);
  const outOfStock = product.stock <= 0;

  const handleSubmit = async () => {
    if (!name.trim()) return showToast('أدخل الاسم الكامل', 'error');
    if (!phone.trim()) return showToast('أدخل رقم الهاتف', 'error');
    if (!wilaya) return showToast('اختر الولاية', 'error');
    if (!commune) return showToast('اختر البلدية', 'error');

    setSubmitting(true);
    try {
      await createOrder({
        store_id: product.store_id,
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        wilaya, commune,
        total_amount: total,
        delivery_fee: deliveryFee,
        delivery_type: deliveryType,
        items: [{
          product_id: product.id,
          product_title: product.title,
          quantity,
          unit_price: Number(product.price),
          total_price: subtotal,
        }],
      });
      setConfirmed(true);
    } catch (cause) {
      console.error('quick checkout failed', cause);
      showToast('حدث خطأ أثناء إنشاء الطلب', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 animate-fade-in" onClick={onClose}>
        <div className="w-full max-w-md rounded-t-3xl bg-white dark:bg-slate-900 p-8 text-center shadow-2xl animate-slide-up-sheet" onClick={(e) => e.stopPropagation()}>
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
            <Check className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-white">تم تأكيد طلبك</h2>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">سيتصل بك التاجر لتأكيد التوصيل. الدفع عند الاستلام.</p>
          <button onClick={onClose} className="mt-6 w-full rounded-xl bg-teal-600 py-3.5 font-bold text-white transition hover:bg-teal-700">
            متابعة المشاهدة
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 animate-fade-in" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-t-3xl bg-white dark:bg-slate-900 shadow-2xl animate-slide-up-sheet max-h-[88dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
          <h2 className="font-bold text-gray-800 dark:text-white">إتمام الطلب</h2>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-slate-800" aria-label="إغلاق">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div className="space-y-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {/* Product summary */}
          <div className="flex items-center gap-3 rounded-2xl bg-gray-50 dark:bg-slate-800 p-3">
            <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-xl bg-gray-200 dark:bg-slate-700">
              {product.images[0] && <img src={product.images[0]} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-gray-800 dark:text-white">{product.title}</p>
              <p className="text-sm font-bold text-teal-600 dark:text-teal-400">{formatPrice(Number(product.price))}</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 dark:border-slate-600 text-gray-600 dark:text-gray-300" aria-label="إنقاص">
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-6 text-center text-sm font-bold text-gray-800 dark:text-white">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                disabled={outOfStock}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 dark:border-slate-600 text-gray-600 dark:text-gray-300 disabled:opacity-40"
                aria-label="زيادة"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Customer info */}
          <div className="space-y-3">
            <div className="relative">
              <User className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input value={name} onChange={(e) => setName(e.target.value)} className="modal-input pr-10" placeholder="الاسم الكامل" />
            </div>
            <div className="relative">
              <Phone className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" className="modal-input pr-10" dir="ltr" placeholder="06 00 00 00 00" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="relative">
                <MapPin className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <select value={wilaya} onChange={(e) => { setWilaya(e.target.value); setCommune(''); }} className="modal-input pr-10">
                  <option value="">الولاية</option>
                  {WILAYAS.map((w) => <option key={w.code} value={w.name}>{w.code} - {w.name}</option>)}
                </select>
              </div>
              <select value={commune} onChange={(e) => setCommune(e.target.value)} className="modal-input" disabled={!wilaya}>
                <option value="">البلدية</option>
                {selectedWilaya?.communes.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          {/* Delivery type */}
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => setDeliveryType('home')} className={`flex items-center justify-center gap-2 rounded-xl border-2 p-3 text-sm font-semibold transition-all ${deliveryType === 'home' ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-300' : 'border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-300'}`}>
              <Home className="h-4 w-4" /> منزل
            </button>
            <button onClick={() => setDeliveryType('desk')} className={`flex items-center justify-center gap-2 rounded-xl border-2 p-3 text-sm font-semibold transition-all ${deliveryType === 'desk' ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-300' : 'border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-300'}`}>
              <Package className="h-4 w-4" /> مكتب
            </button>
          </div>

          {/* Total */}
          <div className="space-y-1.5 rounded-2xl bg-gray-50 dark:bg-slate-800 p-4 text-sm">
            <div className="flex justify-between text-gray-600 dark:text-gray-300">
              <span>المنتج × {quantity}</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <div className="flex justify-between text-gray-600 dark:text-gray-300">
              <span className="flex items-center gap-1"><Truck className="h-4 w-4" /> التوصيل</span>
              <span>{selectedWilaya ? formatPrice(deliveryFee) : '—'}</span>
            </div>
            <div className="flex justify-between border-t border-gray-200 dark:border-slate-700 pt-2 text-base font-bold text-gray-800 dark:text-white">
              <span>الإجمالي</span>
              <span className="text-teal-600 dark:text-teal-400">{formatPrice(total)}</span>
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={submitting || outOfStock}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-4 font-bold text-white shadow-lg transition hover:bg-teal-700 disabled:opacity-50"
          >
            {submitting
              ? <Loader2 className="h-5 w-5 animate-spin" />
              : <><ShieldCheck className="h-5 w-5" /> تأكيد الطلب (الدفع عند الاستلام)</>}
          </button>
          {outOfStock && <p className="text-center text-xs text-red-500">هذا المنتج غير متوفر حالياً</p>}
        </div>
      </div>
    </div>
  );
}
