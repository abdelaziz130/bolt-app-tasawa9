import { useEffect, useState } from 'react';
import { AlertTriangle, Snowflake, CheckCircle, RotateCcw, X, Phone, MapPin, Store, MessageSquare } from 'lucide-react';
import { getOrders, getAllStores, resolveDispute } from '@/lib/db';
import { useToast } from '@/contexts/ToastContext';
import { formatPrice, formatDateTime } from '@/lib/formatters';
import type { Order, Store as StoreType, DisputeStatus } from '@/lib/types';

const DISPUTE_LABELS: Record<DisputeStatus, { label: string; class: string }> = {
  none: { label: 'لا يوجد', class: 'bg-gray-100 text-gray-500' },
  open: { label: 'نزاع مفتوح', class: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' },
  frozen: { label: 'أموال مجمدة', class: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  resolved: { label: 'تم الحل', class: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' },
  refunded: { label: 'تم الاسترداد', class: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' },
};

export function AdminDisputesPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [stores, setStores] = useState<StoreType[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<DisputeStatus | 'all'>('all');
  const [selected, setSelected] = useState<Order | null>(null);
  const [resolution, setResolution] = useState('');
  const [acting, setActing] = useState(false);

  const loadData = async () => {
    try {
      const [o, s] = await Promise.all([getOrders(), getAllStores()]);
      setOrders(o.filter((order) => order.is_disputed));
      setStores(s);
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const storeName = (id: string) => stores.find((s) => s.id === id)?.name || '—';

  const handleAction = async (id: string, status: 'frozen' | 'resolved' | 'refunded') => {
    if (status !== 'frozen' && !resolution.trim()) { showToast('أدخل ملاحظات الحل', 'error'); return; }
    setActing(true);
    try {
      await resolveDispute(id, status, resolution.trim() || status === 'frozen' ? 'تم تجميد الطلب' : resolution.trim());
      showToast(status === 'frozen' ? 'تم تجميد الطلب' : status === 'resolved' ? 'تم حل النزاع' : 'تم تسجيل الاسترداد', 'success');
      setResolution('');
      setSelected(null);
      loadData();
    } catch (error) {
      console.error('dispute action failed', error);
      showToast('تعذر تنفيذ الإجراء', 'error');
    } finally { setActing(false); }
  };

  if (loading) return <div className="p-12 text-center"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" /></div>;

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.dispute_status === filter);

  return (
    <div dir="rtl">
      <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-800 dark:text-white mb-6"><AlertTriangle className="h-6 w-6 text-amber-500" /> مركز النزاعات</h1>

      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {([
          { v: 'all' as const, label: 'الكل' },
          { v: 'open' as const, label: 'مفتوحة' },
          { v: 'frozen' as const, label: 'مجمدة' },
          { v: 'resolved' as const, label: 'محلولة' },
          { v: 'refunded' as const, label: 'مستردة' },
        ]).map((f) => (
          <button key={f.v} onClick={() => setFilter(f.v)} className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium ${filter === f.v ? 'bg-teal-600 text-white' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'}`}>{f.label}</button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-12 text-center">
            <AlertTriangle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">لا توجد نزاعات</p>
          </div>
        ) : filtered.map((o) => (
          <div key={o.id} className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => setSelected(o)}>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-bold text-gray-800 dark:text-white text-sm">{o.customer_name}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${DISPUTE_LABELS[o.dispute_status].class}`}>{DISPUTE_LABELS[o.dispute_status].label}</span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400">
                  <span className="flex items-center gap-1"><Store className="w-3 h-3" /> {storeName(o.store_id)}</span>
                  <span className="flex items-center gap-1"><Phone className="w-3 h-3" /><span dir="ltr">{o.customer_phone}</span></span>
                  <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {o.wilaya}</span>
                </div>
                <p className="mt-1 text-xs text-gray-500 line-clamp-1">السبب: {o.dispute_reason || '—'}</p>
              </div>
              <div className="text-left"><p className="text-sm font-bold text-teal-600 dark:text-teal-400">{formatPrice(Number(o.total_amount))}</p><p className="text-xs text-gray-400">{formatDateTime(o.created_at)}</p></div>
            </div>
          </div>
        ))}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => { setSelected(null); setResolution(''); }}>
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-gray-800 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">تفاصيل النزاع</h2>
              <button onClick={() => { setSelected(null); setResolution(''); }} className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700"><X className="h-5 w-5 text-gray-500" /></button>
            </div>
            <div className="space-y-4 p-6">
              <div className="rounded-xl bg-gray-50 dark:bg-gray-900 p-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-gray-500">العميل</span><span className="font-semibold text-gray-800 dark:text-white">{selected.customer_name}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">الهاتف</span><span className="font-semibold text-gray-800 dark:text-white" dir="ltr">{selected.customer_phone}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">المتجر</span><span className="font-semibold text-gray-800 dark:text-white">{storeName(selected.store_id)}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">الولاية</span><span className="font-semibold text-gray-800 dark:text-white">{selected.wilaya}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">الإجمالي</span><span className="font-bold text-teal-600 dark:text-teal-400">{formatPrice(Number(selected.total_amount))}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">حالة الطلب</span><span className="font-semibold text-gray-800 dark:text-white">{selected.status}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">حالة النزاع</span><span className={`text-xs px-2 py-0.5 rounded-full ${DISPUTE_LABELS[selected.dispute_status].class}`}>{DISPUTE_LABELS[selected.dispute_status].label}</span></div>
              </div>

              <div className="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4">
                <div className="flex items-center gap-2 mb-2"><MessageSquare className="h-4 w-4 text-amber-600" /><span className="text-sm font-bold text-amber-800 dark:text-amber-300">سبب النزاع</span></div>
                <p className="text-sm text-gray-700 dark:text-gray-300">{selected.dispute_reason || 'لم يحدد العميل سبباً'}</p>
              </div>

              {selected.dispute_resolution && (
                <div className="rounded-xl bg-gray-50 dark:bg-gray-900 p-4">
                  <p className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">ملاحظات سابقة</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{selected.dispute_resolution}</p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">ملاحظات الحل</label>
                <textarea value={resolution} onChange={(e) => setResolution(e.target.value)} rows={3} className="modal-input" placeholder="اكتب ملاحظات الإجراء المتخذ..." />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button onClick={() => handleAction(selected.id, 'frozen')} disabled={acting || selected.dispute_status === 'frozen'} className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-40"><Snowflake className="h-4 w-4" /> تجميد</button>
                <button onClick={() => handleAction(selected.id, 'resolved')} disabled={acting || selected.dispute_status === 'resolved'} className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-40"><CheckCircle className="h-4 w-4" /> حل</button>
                <button onClick={() => handleAction(selected.id, 'refunded')} disabled={acting || selected.dispute_status === 'refunded'} className="flex items-center justify-center gap-2 rounded-xl bg-purple-600 py-3 text-sm font-bold text-white transition hover:bg-purple-700 disabled:opacity-40"><RotateCcw className="h-4 w-4" /> استرداد</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
