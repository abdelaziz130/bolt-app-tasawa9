import { useEffect, useState } from 'react';
import { Package, Store, Search, Trash2 } from 'lucide-react';
import { getProducts, getAllStores, deleteProduct } from '@/lib/db';
import { useToast } from '@/contexts/ToastContext';
import { formatPrice } from '@/lib/formatters';
import type { Product, Store as StoreType } from '@/lib/types';

export function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [stores, setStores] = useState<StoreType[]>([]);
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    Promise.all([getProducts(), getAllStores()]).then(([p, s]) => {
      setProducts(p); setStores(s);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm('هل تريد حذف هذا المنتج نهائياً؟')) return;
    try {
      await deleteProduct(id);
      setProducts((current) => current.filter((product) => product.id !== id));
      showToast('تم حذف المنتج', 'success');
    } catch (error) {
      console.error('admin product deletion failed', error);
      showToast('تعذر حذف المنتج', 'error');
    }
  };

  if (loading) return <div className="p-12 text-center"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" /></div>;

  const storeName = (id: string) => stores.find((s) => s.id === id)?.name || '—';
  const filtered = products.filter((p) => p.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">جميع المنتجات</h1>
      <div className="relative mb-6">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="بحث..." className="w-full rounded-xl border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-white pr-10 pl-4 py-2.5 text-sm focus:outline-none focus:border-teal-500" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((p) => (
          <div key={p.id} className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg transition-shadow">
            {p.images[0] && <img src={p.images[0]} alt="" className="w-full h-40 object-cover" />}
            <div className="p-4">
              <p className="font-bold text-gray-800 dark:text-white text-sm truncate">{p.title}</p>
              <p className="text-xs text-gray-400 flex items-center gap-1 mt-1"><Store className="w-3 h-3" /> {storeName(p.store_id)}</p>
              <p className="text-lg font-bold text-teal-600 dark:text-teal-400 mt-2">{formatPrice(Number(p.price))}</p>
              <p className="text-xs text-gray-400 mt-1">المخزون: {p.stock}</p>
              <button onClick={() => handleDelete(p.id)} className="mt-3 flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400">
                <Trash2 className="h-3.5 w-3.5" /> حذف المنتج
              </button>
            </div>
          </div>
        ))}
      </div>
      {filtered.length === 0 && (
        <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-12 text-center">
          <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">لا توجد منتجات</p>
        </div>
      )}
    </div>
  );
}
