import { useEffect, useState } from 'react';
import { ShoppingCart, Phone, MapPin, Calendar, X, Store, Check, Ban, Download } from 'lucide-react';
import { getOrders, updateOrderStatus, getAllStores, exportToCsv } from '@/lib/db';
import { useToast } from '@/contexts/ToastContext';
import { formatPrice, formatDateTime } from '@/lib/formatters';
import type { Order, Store as StoreType, OrderStatus } from '@/lib/types';

const STATUS_OPTIONS: Array<{ value: OrderStatus; label: string }> = [
  { value: 'pending', label: 'قيد الانتظار' },
  { value: 'approved', label: 'تم التأكيد' },
  { value: 'delivered', label: 'تم التوصيل' },
  { value: 'rejected', label: 'مرفوض' },
  { value: 'cancelled', label: 'ملغي' },
];

export function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [stores, setStores] = useState<StoreType[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [selected, setSelected] = useState<Order | null>(null);

  const loadData = async () => {
    try {
      const [o, s] = await Promise.all([getOrders(), getAllStores()]);
      setOrders(o); setStores(s);
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const handleStatus = async (id: string, status: OrderStatus) => {
    await updateOrderStatus(id, status);
    showToast('تم تحديث الحالة', 'success');
    loadData();
  };

  if (loading) return <div className="p-12 text-center"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" /></div>;

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.status === filter);
  const storeName = (id: string) => stores.find((s) => s.id === id)?.name || '—';

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">جميع الطلبات</h1>
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        <button onClick={() => setFilter('all')} className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium ${filter === 'all' ? 'bg-teal-600 text-white' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'}`}>الكل</button>
        {STATUS_OPTIONS.map((s) => <button key={s.value} onClick={() => setFilter(s.value)} className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium ${filter === s.value ? 'bg-teal-600 text-white' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'}`}>{s.label}</button>)}
        <button onClick={() => exportToCsv('orders.csv', filtered.map((o) => ({ id: o.id.slice(0, 8), customer: o.customer_name, phone: o.customer_phone, wilaya: o.wilaya, commune: o.commune, total: o.total_amount, delivery_fee: o.delivery_fee, status: o.status, store: storeName(o.store_id), date: o.created_at, disputed: o.is_disputed })))} disabled={filtered.length === 0} className="flex-shrink-0 flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50">
          <Download className="w-4 h-4" /> تصدير CSV
        </button>
      </div>
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-12 text-center">
            <ShoppingCart className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">لا توجد طلبات</p>
          </div>
        ) : filtered.map((o) => (
          <div key={o.id} className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => setSelected(o)}>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-bold text-gray-800 dark:text-white text-sm">{o.customer_name}</span>
                  <span className="flex items-center gap-1 text-xs text-gray-400"><Store className="w-3 h-3" /> {storeName(o.store_id)}</span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400">
                  <span className="flex items-center gap-1"><Phone className="w-3 h-3" /><span dir="ltr">{o.customer_phone}</span></span>
                  <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {o.wilaya}</span>
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDateTime(o.created_at)}</span>
                </div>
              </div>
              <div className="text-left">
                <p className="text-lg font-bold text-teal-600 dark:text-teal-400">{formatPrice(Number(o.total_amount))}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={() => setSelected(null)}>
          <div className="w-full max-w-md h-full overflow-y-auto bg-white dark:bg-gray-800 shadow-2xl" onClick={(e) => e.stopPropagation()} dir="rtl">
            <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 flex items-center justify-between z-10">
              <h2 className="font-bold text-gray-800 dark:text-white">تفاصيل الطلب</h2>
              <button onClick={() => setSelected(null)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <div className="p-4 space-y-4">
              <div className="rounded-xl bg-gray-50 dark:bg-gray-900 p-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-gray-500">الاسم</span><span className="font-semibold text-gray-800 dark:text-white">{selected.customer_name}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">الهاتف</span><span className="font-semibold text-gray-800 dark:text-white" dir="ltr">{selected.customer_phone}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">الولاية</span><span className="font-semibold text-gray-800 dark:text-white">{selected.wilaya}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">البلدية</span><span className="font-semibold text-gray-800 dark:text-white">{selected.commune}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">المتجر</span><span className="font-semibold text-gray-800 dark:text-white">{storeName(selected.store_id)}</span></div>
              </div>
              <div className="rounded-xl bg-gray-50 dark:bg-gray-900 p-4">
                <h3 className="font-bold text-gray-800 dark:text-white mb-3">المنتجات</h3>
                <div className="space-y-2">
                  {selected.items?.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span className="text-gray-700 dark:text-gray-300">{item.product_title} ({item.quantity}×)</span>
                      <span className="font-bold text-gray-800 dark:text-white">{formatPrice(Number(item.total_price))}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800 p-4">
                <div className="flex justify-between"><span className="font-bold text-gray-800 dark:text-white">الإجمالي</span><span className="text-lg font-bold text-teal-600 dark:text-teal-400">{formatPrice(Number(selected.total_amount))}</span></div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => handleStatus(selected.id, 'approved')} className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl py-3 text-sm"><Check className="w-4 h-4" /> قبول</button>
                <button onClick={() => handleStatus(selected.id, 'rejected')} className="flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl py-3 text-sm"><Ban className="w-4 h-4" /> رفض</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
