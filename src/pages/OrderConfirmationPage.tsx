import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle, Package, MapPin, Phone, Truck, Home, AlertTriangle, Send } from 'lucide-react';
import { getOrderById, flagOrderDisputed } from '@/lib/db';
import { formatPrice, formatDateTime } from '@/lib/formatters';
import { useToast } from '@/contexts/ToastContext';
import type { Order } from '@/lib/types';

export function OrderConfirmationPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDispute, setShowDispute] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    getOrderById(id).then((o) => { setOrder(o); setLoading(false); }).catch(() => setLoading(false));
  }, [id]);

  const handleDispute = async () => {
    if (!order || !disputeReason.trim()) { showToast('أدخل سبب النزاع', 'error'); return; }
    setSubmitting(true);
    try {
      await flagOrderDisputed(order.id, disputeReason.trim());
      setOrder({ ...order, is_disputed: true, dispute_reason: disputeReason.trim(), dispute_status: 'open' });
      setShowDispute(false);
      setDisputeReason('');
      showToast('تم الإبلاغ عن النزاع، ستقوم الإدارة بمراجعته', 'success');
    } catch (error) {
      console.error('dispute flag failed', error);
      showToast('تعذر تسجيل النزاع', 'error');
    } finally { setSubmitting(false); }
  };

  if (loading) return <div className="flex items-center justify-center py-24"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" /></div>;

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-gray-500 mb-4">الطلب غير موجود</p>
        <Link to="/" className="text-teal-600 font-bold">العودة للرئيسية</Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="text-center mb-8">
        <CheckCircle className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">تم استلام طلبك!</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">سيتم التواصل معك قريباً لتأكيد الطلب</p>
      </div>

      <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-6 space-y-4">
        <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-gray-700">
          <span className="text-sm text-gray-500">رقم الطلب</span>
          <span className="font-mono text-sm font-bold text-gray-800 dark:text-white" dir="ltr">{order.id.slice(0, 8).toUpperCase()}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500">التاريخ</span>
          <span className="text-sm font-medium text-gray-800 dark:text-white">{formatDateTime(order.created_at)}</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Package className="w-4 h-4 text-gray-400" />
          <span className="text-gray-500">الحالة:</span>
          <span className="font-medium text-amber-600">{order.status === 'pending' ? 'قيد الانتظار' : order.status}</span>
        </div>

        <div className="pt-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
          <h3 className="font-bold text-gray-800 dark:text-white text-sm mb-2">معلومات التوصيل</h3>
          <div className="flex items-center gap-2 text-sm"><Phone className="w-4 h-4 text-gray-400" /><span className="text-gray-600 dark:text-gray-400">{order.customer_name}</span><span className="text-gray-400" dir="ltr">{order.customer_phone}</span></div>
          <div className="flex items-center gap-2 text-sm"><MapPin className="w-4 h-4 text-gray-400" /><span className="text-gray-600 dark:text-gray-400">{order.wilaya} - {order.commune}</span></div>
          <div className="flex items-center gap-2 text-sm">{order.delivery_type === 'home' ? <Home className="w-4 h-4 text-gray-400" /> : <Package className="w-4 h-4 text-gray-400" />}<span className="text-gray-600 dark:text-gray-400">{order.delivery_type === 'home' ? 'توصيل للمنزل' : 'توصيل للمكتب'}</span></div>
          {order.address && <p className="text-sm text-gray-500 mr-6">{order.address}</p>}
        </div>

        <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
          <h3 className="font-bold text-gray-800 dark:text-white text-sm mb-2">المنتجات</h3>
          <div className="space-y-2">
            {order.items?.map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">{item.product_title} × {item.quantity}</span>
                <span className="font-medium text-gray-800 dark:text-white">{formatPrice(Number(item.total_price))}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
          <div className="flex justify-between text-sm"><span className="text-gray-500">التوصيل</span><span className="font-medium text-gray-800 dark:text-white">{formatPrice(Number(order.delivery_fee))}</span></div>
          <div className="flex justify-between"><span className="font-bold text-gray-800 dark:text-white">الإجمالي</span><span className="text-xl font-bold text-teal-600 dark:text-teal-400">{formatPrice(Number(order.total_amount))}</span></div>
        </div>
      </div>

      <div className="flex gap-3 mt-6">
        <Link to="/track" className="flex-1 text-center bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl py-3 transition-colors">تتبع الطلب</Link>
        <Link to="/" className="flex-1 text-center border-2 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-bold rounded-xl py-3 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">متابعة التسوق</Link>
      </div>

      {order.is_disputed ? (
        <div className="mt-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4 text-center">
          <p className="flex items-center justify-center gap-2 text-sm font-medium text-amber-700 dark:text-amber-300"><AlertTriangle className="h-4 w-4" /> تم الإبلاغ عن هذا الطلب كنزاع — الإدارة تراجع المشكلة</p>
        </div>
      ) : (
        <div className="mt-4">
          {!showDispute ? (
            <button onClick={() => setShowDispute(true)} className="flex w-full items-center justify-center gap-2 text-sm font-medium text-red-500 hover:text-red-600 transition-colors">
              <AlertTriangle className="h-4 w-4" /> الإبلاغ عن مشكلة في هذا الطلب
            </button>
          ) : (
            <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 space-y-3">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">صف المشكلة</label>
              <textarea value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} rows={3} className="modal-input" placeholder="مثال: المنتج لم يصل أو وصل تالف..." />
              <div className="flex gap-2">
                <button onClick={handleDispute} disabled={submitting} className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"><Send className="h-4 w-4" /> إرسال</button>
                <button onClick={() => setShowDispute(false)} className="rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-2.5 text-sm font-medium text-gray-600 dark:text-gray-400">إلغاء</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
