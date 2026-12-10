import { useEffect, useState } from 'react';
import { Store, X, ToggleRight, ToggleLeft } from 'lucide-react';
import { getAllStores, updateStore, getProfiles } from '@/lib/db';
import { useToast } from '@/contexts/ToastContext';
import { formatDate } from '@/lib/formatters';
import type { Store as StoreType, Profile } from '@/lib/types';

export function AdminStoresPage() {
  const { showToast } = useToast();
  const [stores, setStores] = useState<StoreType[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<StoreType | null>(null);

  const loadData = async () => {
    try {
      const [s, p] = await Promise.all([getAllStores(), getProfiles()]);
      setStores(s); setProfiles(p);
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const toggleActive = async (store: StoreType) => {
    await updateStore(store.id, { is_active: !store.is_active });
    showToast('تم تحديث الحالة', 'success');
    loadData();
  };

  if (loading) return <div className="p-12 text-center"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" /></div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">إدارة المتاجر</h1>
      <div className="space-y-3">
        {stores.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-12 text-center">
            <Store className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">لا توجد متاجر</p>
          </div>
        ) : stores.map((s) => {
          const owner = profiles.find((p) => p.id === s.owner_id);
          return (
            <div key={s.id} className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 hover:shadow-md transition-shadow">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex items-center gap-3 flex-1 cursor-pointer" onClick={() => setSelected(s)}>
                  {s.logo_url ? <img src={s.logo_url} alt="" className="w-12 h-12 rounded-xl object-cover" /> : <div className="w-12 h-12 rounded-xl bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center"><Store className="w-6 h-6 text-teal-600" /></div>}
                  <div>
                    <p className="font-bold text-gray-800 dark:text-white text-sm">{s.name}</p>
                    <p className="text-xs text-gray-400">{s.wilaya} - {s.commune}</p>
                    <p className="text-xs text-gray-400">المالك: {owner?.full_name || '—'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-400">{formatDate(s.created_at)}</span>
                  <button onClick={() => toggleActive(s)} className="flex items-center gap-1">
                    {s.is_active ? <ToggleRight className="w-8 h-8 text-emerald-500" /> : <ToggleLeft className="w-8 h-8 text-gray-400" />}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setSelected(null)}>
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-gray-800 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">تفاصيل المتجر</h2>
              <button onClick={() => setSelected(null)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <div className="p-6 space-y-3">
              {selected.logo_url && <img src={selected.logo_url} alt="" className="w-24 h-24 rounded-2xl object-cover" />}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-gray-500">الاسم:</span> <span className="font-semibold text-gray-800 dark:text-white">{selected.name}</span></div>
                <div><span className="text-gray-500">المعرف:</span> <span className="font-semibold text-gray-800 dark:text-white" dir="ltr">{selected.slug}</span></div>
                <div><span className="text-gray-500">الولاية:</span> <span className="font-semibold text-gray-800 dark:text-white">{selected.wilaya}</span></div>
                <div><span className="text-gray-500">البلدية:</span> <span className="font-semibold text-gray-800 dark:text-white">{selected.commune}</span></div>
                <div><span className="text-gray-500">الحالة:</span> <span className={`font-semibold ${selected.is_active ? 'text-emerald-600' : 'text-red-600'}`}>{selected.is_active ? 'نشط' : 'معطل'}</span></div>
                <div><span className="text-gray-500">اللون:</span> <span className="inline-block w-6 h-6 rounded-full" style={{ backgroundColor: selected.theme_color }} /></div>
              </div>
              {selected.description && <div className="pt-2"><span className="text-sm text-gray-500">الوصف:</span><p className="text-sm text-gray-700 dark:text-gray-300 mt-1">{selected.description}</p></div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
