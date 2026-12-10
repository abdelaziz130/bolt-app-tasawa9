import { useState } from 'react';
import { Search, Package, MapPin, Phone, Calendar, Truck, Home, CheckCircle, Clock, XCircle, Ban } from 'lucide-react';
import { getOrderById } from '@/lib/db';
import { formatPrice, formatDateTime } from '@/lib/formatters';
import type { Order } from '@/lib/types';

const STATUS_MAP = {
  pending: { label: 'قيد الانتظار', icon: Clock, color: 'text-amber-600', bg: 'bg-amber-100 dark:bg-amber-900/30' },
  approved: { label: 'تم التأكيد', icon: CheckCircle, color: 'text-blue-600', bg: 'bg-blue-100 dark:bg-blue-900/30' },
  delivered: { label: 'تم التوصيل', icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-100 dark:bg-emerald-900/30' },
  rejected: { label: 'مرفوض', icon: XCircle, color: 'text-red-600', bg: 'bg-red-100 dark:bg-red-900/30' },
  cancelled: { label: 'ملغي', icon: Ban, color: 'text-gray-600', bg: 'bg-gray-100 dark:bg-gray-700' },
};

export function TrackOrderPage() {
  const [orderId, setOrderId] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId.trim()) return;
    setLoading(true);
    try {
      const o = await getOrderById(orderId.trim());
      setOrder(o);
      setSearched(true);
    } catch {
      setOrder(null);
      setSearched(true);
    }
    setLoading(false);
  };

  const status = order ? STATUS_MAP[order.status] : null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">تتبع الطلب</h1>

      <form onSubmit={handleSearch} className="flex gap-2 mb-6">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" value={orderId} onChange={(e) => setOrderId(e.target.value)} placeholder="أدخل رقم الطلب..." className="w-full rounded-xl border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-white pr-10 pl-4 py-2.5 text-sm focus:outline-none focus:border-teal-500" dir="ltr" />
        </div>
        <button type="submit" disabled={loading} className="bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-xl px-6 py-2.5 text-sm transition-colors">بحث</button>
      </form>

      {searched && !order && (
        <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-12 text-center">
          <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">لم يتم العثور على الطلب</p>
        </div>
      )}

      {order && status && (
        <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-400">رقم الطلب</p>
              <p className="font-mono font-bold text-gray-800 dark:text-white" dir="ltr">{order.id.slice(0, 8).toUpperCase()}</p>
            </div>
            <div className={`flex items-center gap-2 px-4 py-2 rounded-xl ${status.bg}`}>
              <status.icon className={`w-5 h-5 ${status.color}`} />
              <span className={`font-bold text-sm ${status.color}`}>{status.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Calendar className="w-4 h-4" />
            {formatDateTime(order.created_at)}
          </div>

          <div className="pt-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
            <div className="flex items-center gap-2 text-sm"><Phone className="w-4 h-4 text-gray-400" /><span className="text-gray-600 dark:text-gray-400">{order.customer_name}</span><span className="text-gray-400" dir="ltr">{order.customer_phone}</span></div>
            <div className="flex items-center gap-2 text-sm"><MapPin className="w-4 h-4 text-gray-400" /><span className="text-gray-600 dark:text-gray-400">{order.wilaya} - {order.commune}</span></div>
            <div className="flex items-center gap-2 text-sm">{order.delivery_type === 'home' ? <Home className="w-4 h-4 text-gray-400" /> : <Truck className="w-4 h-4 text-gray-400" />}<span className="text-gray-600 dark:text-gray-400">{order.delivery_type === 'home' ? 'توصيل للمنزل' : 'توصيل للمكتب'}</span></div>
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

          <div className="pt-4 border-t border-gray-200 dark:border-gray-700 flex justify-between">
            <span className="font-bold text-gray-800 dark:text-white">الإجمالي</span>
            <span className="text-xl font-bold text-teal-600 dark:text-teal-400">{formatPrice(Number(order.total_amount))}</span>
          </div>
        </div>
      )}
    </div>
  );
}
