import { useEffect, useRef, useState } from 'react';
import { Image, Plus, Trash2, X, Loader2, ExternalLink, Power } from 'lucide-react';
import { getAllAds, createAd, deleteAd, updateAd, uploadAdImage } from '@/lib/db';
import { useToast } from '@/contexts/ToastContext';
import { formatDate } from '@/lib/formatters';
import type { Ad, AdPlacement } from '@/lib/types';

const PLACEMENT_OPTIONS: Array<{ value: AdPlacement; label: string }> = [
  { value: 'home', label: 'الصفحة الرئيسية' },
  { value: 'reels', label: 'الريلز' },
  { value: 'both', label: 'كلاهما' },
];

export function AdminAdsPage() {
  const { showToast } = useToast();
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [placement, setPlacement] = useState<AdPlacement>('home');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadData = async () => {
    try { setAds(await getAllAds()); } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadAdImage(file);
      setImageUrl(url);
      showToast('تم رفع الصورة', 'success');
    } catch (error) {
      console.error('ad image upload failed', error);
      showToast('تعذر رفع الصورة', 'error');
    } finally { setUploading(false); }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl || !targetUrl.trim()) { showToast('أكمل جميع الحقول', 'error'); return; }
    setSaving(true);
    try {
      await createAd({ title: title.trim(), image_url: imageUrl, target_url: targetUrl.trim(), placement });
      showToast('تم إنشاء الإعلان', 'success');
      setTitle(''); setImageUrl(''); setTargetUrl(''); setPlacement('home'); setShowForm(false);
      loadData();
    } catch (error) {
      console.error('ad create failed', error);
      showToast('تعذر إنشاء الإعلان', 'error');
    } finally { setSaving(false); }
  };

  const handleToggle = async (ad: Ad) => {
    try {
      await updateAd(ad.id, { is_active: !ad.is_active });
      loadData();
      showToast(ad.is_active ? 'تم إيقاف الإعلان' : 'تم تفعيل الإعلان', 'success');
    } catch (error) {
      console.error('ad toggle failed', error);
      showToast('تعذر تحديث الحالة', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('حذف هذا الإعلان نهائياً؟')) return;
    try {
      await deleteAd(id);
      setAds((current) => current.filter((a) => a.id !== id));
      showToast('تم حذف الإعلان', 'success');
    } catch (error) {
      console.error('ad delete failed', error);
      showToast('تعذر حذف الإعلان', 'error');
    }
  };

  if (loading) return <div className="p-12 text-center"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" /></div>;

  return (
    <div dir="rtl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-800 dark:text-white"><Image className="h-6 w-6" /> إدارة الإعلانات</h1>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700">
          <Plus className="h-4 w-4" /> إعلان جديد
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mb-6 space-y-4 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800 animate-slide-down">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-800 dark:text-white">إنشاء إعلان جديد</h2>
            <button type="button" onClick={() => setShowForm(false)} className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700"><X className="h-5 w-5 text-gray-500" /></button>
          </div>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">عنوان الإعلان</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="modal-input" placeholder="عنوان ترويجي..." required />
          </label>
          <div>
            <span className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">صورة البانر</span>
            <div className="flex items-center gap-3">
              <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="flex items-center gap-2 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 px-4 py-3 text-sm font-medium text-gray-600 dark:text-gray-400 transition hover:border-teal-500 disabled:opacity-50">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Image className="h-4 w-4" />} اختيار صورة
              </button>
              {imageUrl && <img src={imageUrl} alt="" className="h-16 w-24 rounded-lg object-cover" />}
            </div>
          </div>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">الرابط المستهدف</span>
            <input value={targetUrl} onChange={(e) => setTargetUrl(e.target.value)} className="modal-input" dir="ltr" placeholder="#/product/xxx أو #/store/xxx" required />
          </label>
          <div>
            <span className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">مكان العرض</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PLACEMENT_OPTIONS.map((opt) => (
                <button key={opt.value} type="button" onClick={() => setPlacement(opt.value)} className={`rounded-xl border-2 p-3 text-sm font-medium transition-all ${placement === opt.value ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-300' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'}`}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <button disabled={saving} className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 font-bold text-white transition hover:bg-teal-700 disabled:opacity-50">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} إنشاء الإعلان
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ads.length === 0 ? (
          <div className="col-span-full rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-12 text-center">
            <Image className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">لا توجد إعلانات</p>
          </div>
        ) : ads.map((ad) => (
          <div key={ad.id} className={`overflow-hidden rounded-2xl border bg-white dark:bg-gray-800 ${ad.is_active ? 'border-gray-200 dark:border-gray-700' : 'border-gray-200 dark:border-gray-700 opacity-60'}`}>
            <div className="relative aspect-[16/7] bg-gray-100 dark:bg-gray-900">
              <img src={ad.image_url} alt={ad.title} className="h-full w-full object-cover" />
              <span className={`absolute top-2 right-2 rounded-full px-2 py-0.5 text-xs font-medium ${ad.is_active ? 'bg-emerald-500 text-white' : 'bg-gray-500 text-white'}`}>{ad.is_active ? 'نشط' : 'متوقف'}</span>
            </div>
            <div className="p-4">
              <p className="text-sm font-bold text-gray-800 dark:text-white truncate">{ad.title}</p>
              <div className="mt-1 flex items-center gap-1 text-xs text-gray-400">
                <ExternalLink className="h-3 w-3" /><span dir="ltr" className="truncate">{ad.target_url}</span>
              </div>
              <p className="mt-1 text-xs text-gray-400">{PLACEMENT_OPTIONS.find((p) => p.value === ad.placement)?.label} · {formatDate(ad.created_at)}</p>
              <div className="mt-3 flex gap-2">
                <button onClick={() => handleToggle(ad)} className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium ${ad.is_active ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'}`}>
                  <Power className="h-3.5 w-3.5" /> {ad.is_active ? 'إيقاف' : 'تفعيل'}
                </button>
                <button onClick={() => handleDelete(ad.id)} className="flex items-center justify-center rounded-lg bg-red-100 px-3 py-2 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-300">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
