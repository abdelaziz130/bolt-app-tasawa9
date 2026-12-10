import { useEffect, useState } from 'react';
import { Package, TrendingUp, ShoppingCart, Store } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getStoreByOwner, getProducts, getOrders } from '@/lib/db';
import { formatPrice } from '@/lib/formatters';
import type { Store as StoreType, Product, Order } from '@/lib/types';
import { Link } from 'react-router-dom';

export function MerchantDashboard() {
  const { profile } = useAuth();
  const [store, setStore] = useState<StoreType | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    Promise.all([getStoreByOwner(profile.id), getProducts(), getOrders()])
      .then(async ([s, allProducts, allOrders]) => {
        setStore(s);
        if (s) {
          setProducts(allProducts.filter((p) => p.store_id === s.id));
          setOrders(allOrders.filter((o) => o.store_id === s.id));
        }
        setLoading(false);
      }).catch(() => setLoading(false));
  }, [profile]);

  if (loading) return <div className="p-12 text-center"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" /></div>;

  if (!store) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">لوحة التحكم</h1>
        <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-12 text-center">
          <Store className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400 mb-4">لم تقم بإنشاء متجرك بعد</p>
          <Link to="/merchant/store" className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl px-6 py-3 transition-colors">
            <Store className="w-5 h-5" /> إنشاء متجر
          </Link>
        </div>
      </div>
    );
  }

  const pendingOrders = orders.filter((o) => o.status === 'pending').length;
  const totalRevenue = orders.filter((o) => o.status === 'approved' || o.status === 'delivered').reduce((sum, o) => sum + Number(o.total_amount), 0);

  const stats = [
    { label: 'المنتجات', value: products.length, icon: Package, color: 'teal' },
    { label: 'الطلبات', value: orders.length, icon: ShoppingCart, color: 'blue' },
    { label: 'طلبات معلقة', value: pendingOrders, icon: ShoppingCart, color: 'amber' },
    { label: 'الإيرادات', value: formatPrice(totalRevenue), icon: TrendingUp, color: 'emerald' },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">لوحة التحكم</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{store.name}</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-${s.color}-100 dark:bg-${s.color}-900/30`}>
              <s.icon className={`w-5 h-5 text-${s.color}-600 dark:text-${s.color}-400`} />
            </div>
            <p className="text-2xl font-bold text-gray-800 dark:text-white">{s.value}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{s.label}</p>
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="font-bold text-gray-800 dark:text-white">أحدث الطلبات</h2>
        </div>
        {orders.length === 0 ? (
          <div className="p-8 text-center text-gray-400">لا توجد طلبات</div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {orders.slice(0, 5).map((o) => (
              <div key={o.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-800 dark:text-white">{o.customer_name}</p>
                  <p className="text-xs text-gray-400">{o.wilaya} - {o.commune}</p>
                </div>
                <div className="text-left">
                  <p className="text-sm font-bold text-teal-600 dark:text-teal-400">{formatPrice(Number(o.total_amount))}</p>
                  <p className="text-xs text-gray-400">{o.status}</p>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="p-3 border-t border-gray-200 dark:border-gray-700">
          <Link to="/merchant/orders" className="block text-center text-sm text-teal-600 dark:text-teal-400 font-medium hover:underline">عرض كل الطلبات</Link>
        </div>
      </div>
    </div>
  );
}
