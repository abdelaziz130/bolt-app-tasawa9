import { useEffect, useState } from 'react';
import { ShoppingCart, Phone, MapPin, Calendar, Check, Ban, Trash2, X, Eye, MessageCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { getStoreByOwner, getOrders, updateOrderStatus, deleteOrder, getOrderById } from '@/lib/db';
import { formatPrice, formatDateTime } from '@/lib/formatters';
import type { Store, Order, OrderStatus } from '@/lib/types';

const STATUS_OPTIONS: Array<{ value: OrderStatus; label: string }> = [
  { value: 'pending', label: 'قيد الانتظار' },
  { value: 'approved', label: 'تم التأكيد' },
  { value: 'delivered', label: 'تم التوصيل' },
  { value: 'rejected', label: 'مرفوض' },
  { value: 'cancelled', label: 'ملغي' },
];

export function MerchantOrdersPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const [store, setStore] = useState<Store | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [selected, setSelected] = useState<Order | null>(null);

  const loadData = async () => {
    if (!profile) return;
    try {
      const s = await getStoreByOwner(profile.id);
      setStore(s);
      if (s) {
        const ords = await getOrders(s.id);
        setOrders(ords);
      }
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [profile]);

  const handleStatus = async (id: string, status: OrderStatus) => {
    await updateOrderStatus(id, status);
    showToast('تم تحديث الحالة', 'success');
    loadData();
    if (selected?.id === id) {
      const updated = await getOrderById(id);
      setSelected(updated);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('حذف هذا الطلب؟')) return;
    await deleteOrder(id);
    showToast('تم حذف الطلب', 'success');
    setSelected(null);
    loadData();
  };

  const openOrder = async (order: Order) => {
    const full = await getOrderById(order.id);
    setSelected(full);
  };

  if (loading) return <div className="p-12 text-center"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" /></div>;
  if (!store) return <div className="text-center p-12 text-gray-400">أنشئ متجرك أولاً</div>;

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">الطلبات</h1>
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        <button onClick={() => setFilter('all')} className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium ${filter === 'all' ? 'bg-teal-600 text-white' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'}`}>الكل</button>
        {STATUS_OPTIONS.map((s) => <button key={s.value} onClick={() => setFilter(s.value)} className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium ${filter === s.value ? 'bg-teal-600 text-white' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'}`}>{s.label}</button>)}
      </div>
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-12 text-center">
            <ShoppingCart className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">لا توجد طلبات</p>
          </div>
        ) : filtered.map((o) => (
          <div key={o.id} className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => openOrder(o)}>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-bold text-gray-800 dark:text-white text-sm">{o.customer_name}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${o.status === 'pending' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' : o.status === 'approved' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' : o.status === 'delivered' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'}`}>
                    {STATUS_OPTIONS.find((s) => s.value === o.status)?.label}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400">
                  <span className="flex items-center gap-1"><Phone className="w-3 h-3" /><span dir="ltr">{o.customer_phone}</span></span>
                  <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {o.wilaya}</span>
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDateTime(o.created_at)}</span>
                </div>
              </div>
              <div className="text-left">
                <p className="text-lg font-bold text-teal-600 dark:text-teal-400">{formatPrice(Number(o.total_amount))}</p>
                <p className="text-xs text-gray-400">{o.items?.length || 0} منتج</p>
              </div>
              <button onClick={(e) => { e.stopPropagation(); openOrder(o); }} className="p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><Eye className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
      {selected && <OrderDrawer order={selected} onClose={() => setSelected(null)} onStatus={handleStatus} onDelete={handleDelete} />}
    </div>
  );
}

function OrderDrawer({ order, onClose, onStatus, onDelete }: { order: Order; onClose: () => void; onStatus: (id: string, s: OrderStatus) => void; onDelete: (id: string) => void }) {
  const waNumber = order.customer_phone.replace(/\D/g, '').replace(/^0/, '213');
  const waMsg = encodeURIComponent(`مرحباً ${order.customer_name}، بخصوص طلبك من تسوق | Tasawa9`);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={onClose}>
      <div className="w-full max-w-md h-full overflow-y-auto bg-white dark:bg-gray-800 shadow-2xl" onClick={(e) => e.stopPropagation()} dir="rtl">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 flex items-center justify-between z-10">
          <h2 className="font-bold text-gray-800 dark:text-white">تفاصيل الطلب</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
        </div>
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-900">
            <span className={`text-xs px-2 py-1 rounded-full ${order.status === 'pending' ? 'bg-amber-100 text-amber-700' : order.status === 'approved' ? 'bg-blue-100 text-blue-700' : order.status === 'delivered' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-700'}`}>
              {STATUS_OPTIONS.find((s) => s.value === order.status)?.label}
            </span>
            <span className="text-xs text-gray-400">{formatDateTime(order.created_at)}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <a href={`tel:${order.customer_phone}`} className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl py-3 text-sm"><Phone className="w-4 h-4" /> اتصال</a>
            <a href={`https://wa.me/${waNumber}?text=${waMsg}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl py-3 text-sm"><MessageCircle className="w-4 h-4" /> واتساب</a>
          </div>
          {(order.status === 'pending' || order.status === 'approved') && (
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => onStatus(order.id, 'approved')} className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl py-3 text-sm"><Check className="w-4 h-4" /> قبول</button>
              <button onClick={() => onStatus(order.id, 'rejected')} className="flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl py-3 text-sm"><Ban className="w-4 h-4" /> رفض</button>
            </div>
          )}
          <button onClick={() => onStatus(order.id, 'delivered')} className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl py-2.5 text-sm"><Check className="w-4 h-4" /> تم التوصيل</button>
          <button onClick={() => onDelete(order.id)} className="w-full flex items-center justify-center gap-2 text-red-600 border-2 border-red-200 dark:border-red-800 font-bold rounded-xl py-2.5 text-sm hover:bg-red-50 dark:hover:bg-red-900/20"><Trash2 className="w-4 h-4" /> حذف الطلب</button>
          <div className="rounded-xl bg-gray-50 dark:bg-gray-900 p-4 space-y-2 text-sm">
            <h3 className="font-bold text-gray-800 dark:text-white mb-2">معلومات الزبون</h3>
            <div className="flex justify-between"><span className="text-gray-500">الاسم</span><span className="font-semibold text-gray-800 dark:text-white">{order.customer_name}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">الهاتف</span><span className="font-semibold text-gray-800 dark:text-white" dir="ltr">{order.customer_phone}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">الولاية</span><span className="font-semibold text-gray-800 dark:text-white">{order.wilaya}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">البلدية</span><span className="font-semibold text-gray-800 dark:text-white">{order.commune}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">التوصيل</span><span className="font-semibold text-gray-800 dark:text-white">{order.delivery_type === 'home' ? 'منزل' : 'مكتب'}</span></div>
            {order.address && <div className="flex justify-between"><span className="text-gray-500">العنوان</span><span className="font-semibold text-gray-800 dark:text-white">{order.address}</span></div>}
          </div>
          <div className="rounded-xl bg-gray-50 dark:bg-gray-900 p-4">
            <h3 className="font-bold text-gray-800 dark:text-white mb-3">المنتجات</h3>
            <div className="space-y-2">
              {order.items?.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span className="text-gray-700 dark:text-gray-300">{item.product_title} ({item.quantity}×)</span>
                  <span className="font-bold text-gray-800 dark:text-white">{formatPrice(Number(item.total_price))}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800 p-4">
            <div className="flex justify-between"><span className="font-bold text-gray-800 dark:text-white">الإجمالي</span><span className="text-lg font-bold text-teal-600 dark:text-teal-400">{formatPrice(Number(order.total_amount))}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
