import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { MapPin, Phone, User, Truck, Home, Package, ArrowLeft, Check } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { createOrder } from '@/lib/db';
import { WILAYAS } from '@/lib/wilayas';
import { formatPrice } from '@/lib/formatters';
import type { DeliveryType } from '@/lib/types';

export function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [wilaya, setWilaya] = useState('');
  const [commune, setCommune] = useState('');
  const [address, setAddress] = useState('');
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('home');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-500 mb-4">سلتك فارغة</p>
        <Link to="/" className="text-teal-600 font-bold">تصفح المنتجات</Link>
      </div>
    );
  }

  const selectedWilaya = WILAYAS.find((w) => w.name === wilaya);
  const deliveryFee = selectedWilaya ? (deliveryType === 'home' ? selectedWilaya.homeFee : selectedWilaya.deskFee) : 0;
  const total = subtotal + deliveryFee;

  // Group items by store
  const storeGroups = items.reduce((acc, item) => {
    const sid = item.product.store_id;
    if (!acc[sid]) acc[sid] = [];
    acc[sid].push(item);
    return acc;
  }, {} as Record<string, typeof items>);

  const handleSubmit = async () => {
    if (!name.trim()) return showToast('أدخل الاسم الكامل', 'error');
    if (!phone.trim()) return showToast('أدخل رقم الهاتف', 'error');
    if (!wilaya) return showToast('اختر الولاية', 'error');
    if (!commune) return showToast('اختر البلدية', 'error');
    if (deliveryType === 'home' && !address.trim()) return showToast('أدخل العنوان', 'error');

    setSubmitting(true);
    try {
      // Create separate order per store
      const orderIds: string[] = [];
      for (const [storeId, storeItems] of Object.entries(storeGroups)) {
        const storeSubtotal = storeItems.reduce((sum, i) => sum + Number(i.product.price) * i.quantity, 0);
        const storeTotal = storeSubtotal + deliveryFee;
        const order = await createOrder({
          store_id: storeId,
          customer_name: name.trim(),
          customer_phone: phone.trim(),
          wilaya, commune,
          address: address.trim() || undefined,
          total_amount: storeTotal,
          delivery_fee: deliveryFee,
          delivery_type: deliveryType,
          notes: notes.trim() || undefined,
          items: storeItems.map((i) => ({
            product_id: i.product.id,
            product_title: i.product.title,
            quantity: i.quantity,
            unit_price: Number(i.product.price),
            total_price: Number(i.product.price) * i.quantity,
          })),
        });
        orderIds.push(order.id);
      }
      clearCart();
      showToast('تم إنشاء الطلب بنجاح', 'success');
      navigate(`/order/${orderIds[0]}`);
    } catch {
      showToast('حدث خطأ أثناء إنشاء الطلب', 'error');
    }
    setSubmitting(false);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-4">
        <ArrowLeft className="w-4 h-4 rotate-180" /> رجوع
      </button>

      <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">إتمام الطلب</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-6 space-y-4">
            <h2 className="font-bold text-gray-800 dark:text-white">معلومات التوصيل</h2>

            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><User className="w-4 h-4" /> الاسم الكامل</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="modal-input" placeholder="الاسم الكامل" />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><Phone className="w-4 h-4" /> رقم الهاتف</label>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="modal-input" dir="ltr" placeholder="06 00 00 00 00" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><MapPin className="w-4 h-4" /> الولاية</label>
                <select value={wilaya} onChange={(e) => { setWilaya(e.target.value); setCommune(''); }} className="modal-input">
                  <option value="">اختر</option>
                  {WILAYAS.map((w) => <option key={w.code} value={w.name}>{w.code} - {w.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5 block">البلدية</label>
                <select value={commune} onChange={(e) => setCommune(e.target.value)} className="modal-input" disabled={!wilaya}>
                  <option value="">اختر</option>
                  {selectedWilaya?.communes.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5 block">العنوان (للتوصيل للمنزل)</label>
              <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="modal-input" placeholder="الحي، الشارع، رقم المنزل" />
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="font-bold text-gray-800 dark:text-white mb-3">نوع التوصيل</h2>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setDeliveryType('home')} className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${deliveryType === 'home' ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/20' : 'border-gray-200 dark:border-gray-700'}`}>
                <Home className={`w-6 h-6 ${deliveryType === 'home' ? 'text-teal-600' : 'text-gray-400'}`} />
                <span className="text-sm font-bold text-gray-800 dark:text-white">منزل</span>
                {selectedWilaya && <span className="text-xs text-gray-400">{formatPrice(selectedWilaya.homeFee)}</span>}
              </button>
              <button onClick={() => setDeliveryType('desk')} className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${deliveryType === 'desk' ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/20' : 'border-gray-200 dark:border-gray-700'}`}>
                <Package className={`w-6 h-6 ${deliveryType === 'desk' ? 'text-teal-600' : 'text-gray-400'}`} />
                <span className="text-sm font-bold text-gray-800 dark:text-white">مكتب</span>
                {selectedWilaya && <span className="text-xs text-gray-400">{formatPrice(selectedWilaya.deskFee)}</span>}
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-6">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5 block">ملاحظات (اختياري)</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="modal-input resize-none" rows={2} placeholder="أي ملاحظات إضافية" />
          </div>
        </div>

        <div>
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-6 sticky top-20">
            <h2 className="font-bold text-gray-800 dark:text-white mb-4">ملخص الطلب</h2>
            <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
              {items.map((item) => (
                <div key={item.product.id} className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400 truncate flex-1">{item.product.title} × {item.quantity}</span>
                  <span className="font-medium text-gray-800 dark:text-white flex-shrink-0">{formatPrice(Number(item.product.price) * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-2 pt-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex justify-between text-sm"><span className="text-gray-500">المجموع الفرعي</span><span className="font-medium text-gray-800 dark:text-white">{formatPrice(subtotal)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-500 flex items-center gap-1"><Truck className="w-4 h-4" /> التوصيل</span><span className="font-medium text-gray-800 dark:text-white">{deliveryFee > 0 ? formatPrice(deliveryFee) : '—'}</span></div>
              <div className="flex justify-between pt-2 border-t border-gray-200 dark:border-gray-700"><span className="font-bold text-gray-800 dark:text-white">الإجمالي</span><span className="text-xl font-bold text-teal-600 dark:text-teal-400">{formatPrice(total)}</span></div>
            </div>
            <button onClick={handleSubmit} disabled={submitting} className="w-full mt-4 flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-xl py-3.5 shadow-lg transition-colors">
              {submitting ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><Check className="w-5 h-5" /> تأكيد الطلب</>}
            </button>
            <p className="text-xs text-gray-400 text-center mt-3">الدفع عند الاستلام</p>
          </div>
        </div>
      </div>
    </div>
  );
}
