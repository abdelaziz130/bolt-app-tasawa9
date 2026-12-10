import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Package, Store, MapPin, Filter, X } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { AdBanner } from '@/components/AdBanner';
import { getProducts, getStores } from '@/lib/db';
import { WILAYAS } from '@/lib/wilayas';
import type { Product, Store as StoreType } from '@/lib/types';

export function HomePage() {
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('search') || '';
  const [products, setProducts] = useState<Product[]>([]);
  const [stores, setStores] = useState<StoreType[]>([]);
  const [loading, setLoading] = useState(true);
  const [wilayaFilter, setWilayaFilter] = useState('');
  const [storeFilter, setStoreFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [prods, strs] = await Promise.all([
          getProducts({ activeOnly: true, search: searchQuery || undefined }),
          getStores(),
        ]);
        setProducts(prods);
        setStores(strs);
      } catch { /* ignore */ }
      setLoading(false);
    };
    load();
  }, [searchQuery]);

  let filtered = products;
  if (wilayaFilter) {
    const storeIds = stores.filter((s) => s.wilaya === wilayaFilter).map((s) => s.id);
    filtered = filtered.filter((p) => storeIds.includes(p.store_id));
  }
  if (storeFilter) {
    filtered = filtered.filter((p) => p.store_id === storeFilter);
  }

  const hasFilters = wilayaFilter || storeFilter;

  return (
    <div className="max-w-7xl mx-auto px-4 py-4">
      {/* Filter bar */}
      <div className="flex items-center gap-2 mb-4">
        <button onClick={() => setShowFilters(!showFilters)} className="flex items-center gap-1.5 px-4 py-2 rounded-xl border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-sm font-medium hover:border-teal-500 transition-colors">
          <Filter className="w-4 h-4" /> فلترة
          {hasFilters && <span className="w-2 h-2 rounded-full bg-teal-500" />}
        </button>
        {hasFilters && (
          <button onClick={() => { setWilayaFilter(''); setStoreFilter(''); }} className="flex items-center gap-1 text-xs text-gray-400 hover:text-red-500">
            <X className="w-3 h-3" /> مسح الفلاتر
          </button>
        )}
        <div className="flex-1" />
        <span className="text-xs text-gray-400">{filtered.length} منتج</span>
      </div>

      {showFilters && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4 p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 animate-slide-down">
          <div>
            <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><MapPin className="w-4 h-4" /> الولاية</label>
            <select value={wilayaFilter} onChange={(e) => setWilayaFilter(e.target.value)} className="modal-input">
              <option value="">كل الولايات</option>
              {WILAYAS.map((w) => <option key={w.code} value={w.name}>{w.code} - {w.name}</option>)}
            </select>
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><Store className="w-4 h-4" /> المتجر</label>
            <select value={storeFilter} onChange={(e) => setStoreFilter(e.target.value)} className="modal-input">
              <option value="">كل المتاجر</option>
              {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>
      )}

      {/* Featured stores strip (no hero) */}
      {!searchQuery && !hasFilters && stores.length > 0 && (
        <div className="mb-6">
          <div className="flex gap-3 overflow-x-auto pb-2">
            {stores.slice(0, 10).map((s) => (
              <a key={s.id} href={`#/store/${s.slug}`} className="flex-shrink-0 w-36 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-3 hover:shadow-lg transition-shadow text-center">
                {s.logo_url ? <img src={s.logo_url} alt="" className="w-14 h-14 rounded-xl object-cover mx-auto mb-2" /> : <div className="w-14 h-14 rounded-xl bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center mx-auto mb-2"><Store className="w-7 h-7 text-teal-600" /></div>}
                <p className="text-xs font-bold text-gray-800 dark:text-white truncate">{s.name}</p>
                <p className="text-[10px] text-gray-400">{s.wilaya}</p>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Temu-style continuous product grid */}
      <div className="mb-4">
        <AdBanner placement="home" />
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-16"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-12 text-center">
          <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">لا توجد منتجات</p>
        </div>
      ) : (
        <div className="columns-2 sm:columns-3 lg:columns-4 xl:columns-5 gap-3 [&>*]:mb-3">
          {filtered.map((p) => (
            <div key={p.id} className="break-inside-avoid">
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
