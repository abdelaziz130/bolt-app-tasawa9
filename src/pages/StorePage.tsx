import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Store, MapPin, Package, ArrowLeft, Search, BadgeCheck } from 'lucide-react';
import { getStoreBySlug, getProducts, getStoreVerified } from '@/lib/db';
import { ProductCard } from '@/components/ProductCard';
import type { Store as StoreType, Product } from '@/lib/types';

export function StorePage() {
  const { slug } = useParams();
  const [store, setStore] = useState<StoreType | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    if (!slug) return;
    Promise.all([getStoreBySlug(slug), getProducts({ storeId: undefined, activeOnly: true })])
      .then(async ([s, allProducts]) => {
        setStore(s);
        if (s) {
          setProducts(allProducts.filter((p) => p.store_id === s.id));
          getStoreVerified(s.id).then(setVerified).catch(() => setVerified(false));
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="flex items-center justify-center py-24"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" /></div>;

  if (!store) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Store className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-500 mb-4">المتجر غير موجود</p>
        <Link to="/" className="text-teal-600 font-bold">العودة للرئيسية</Link>
      </div>
    );
  }

  const filtered = products.filter((p) => p.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <Link to="/" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-4">
        <ArrowLeft className="w-4 h-4 rotate-180" /> العودة للسوق
      </Link>

      {/* Store header */}
      <div className="rounded-3xl overflow-hidden mb-6" style={{ background: `linear-gradient(135deg, ${store.theme_color}, ${store.theme_color}dd)` }}>
        <div className="p-6 md:p-8 text-white">
          <div className="flex items-center gap-4">
            {store.logo_url ? (
              <img src={store.logo_url} alt="" className="w-16 h-16 md:w-20 md:h-20 rounded-2xl object-cover border-2 border-white/30" />
            ) : (
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-white/20 flex items-center justify-center">
                <Store className="w-8 h-8" />
              </div>
            )}
            <div>
              <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2">
                {store.name}
                {verified && (
                  <span title="تاجر موثّق" className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-xs font-bold">
                    <BadgeCheck className="w-4 h-4" /> تاجر موثّق
                  </span>
                )}
              </h1>
              <p className="text-white/80 text-sm flex items-center gap-1 mt-1"><MapPin className="w-4 h-4" /> {store.wilaya} - {store.commune}</p>
              {store.description && <p className="text-white/70 text-sm mt-2 max-w-lg">{store.description}</p>}
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث في منتجات المتجر..." className="w-full rounded-xl border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-white pr-10 pl-4 py-2.5 text-sm focus:outline-none focus:border-teal-500" />
      </div>

      <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-3 flex items-center gap-2">
        <Package className="w-5 h-5" /> منتجات المتجر ({filtered.length})
      </h2>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-12 text-center">
          <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">لا توجد منتجات في هذا المتجر</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
