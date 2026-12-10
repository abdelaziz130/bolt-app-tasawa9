import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Store, Save, MapPin, Palette } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { getStoreByOwner, createStore, updateStore } from '@/lib/db';
import { slugify } from '@/lib/formatters';
import { WILAYAS } from '@/lib/wilayas';
import type { Store as StoreType } from '@/lib/types';

export function MerchantStorePage() {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [store, setStore] = useState<StoreType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [wilaya, setWilaya] = useState(WILAYAS[0]?.name || '');
  const [commune, setCommune] = useState('');
  const [themeColor, setThemeColor] = useState('#10b981');

  useEffect(() => {
    if (!profile) return;
    getStoreByOwner(profile.id).then((s) => {
      if (s) {
        setStore(s);
        setName(s.name);
        setDescription(s.description || '');
        setLogoUrl(s.logo_url || '');
        setWilaya(s.wilaya);
        setCommune(s.commune);
        setThemeColor(s.theme_color);
      }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [profile]);

  const handleSave = async () => {
    if (!profile) return;
    if (!name.trim()) return showToast('أدخل اسم المتجر', 'error');
    if (!commune.trim()) return showToast('أدخل البلدية', 'error');

    setSaving(true);
    try {
      if (store) {
        await updateStore(store.id, {
          name: name.trim(), description: description.trim() || null,
          logo_url: logoUrl || null, wilaya, commune, theme_color: themeColor,
        });
        showToast('تم تحديث المتجر', 'success');
      } else {
        await createStore({
          owner_id: profile.id,
          name: name.trim(),
          slug: slugify(name),
          description: description.trim() || undefined,
          logo_url: logoUrl || undefined,
          wilaya, commune, theme_color: themeColor,
        });
        showToast('تم إنشاء المتجر', 'success');
        navigate('/merchant');
      }
    } catch {
      showToast('حدث خطأ أثناء الحفظ', 'error');
    }
    setSaving(false);
  };

  if (loading) return <div className="p-12 text-center"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" /></div>;

  const selectedWilaya = WILAYAS.find((w) => w.name === wilaya);

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">{store ? 'إعدادات المتجر' : 'إنشاء متجر جديد'}</h1>
      <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-6 space-y-4">
        <div>
          <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><Store className="w-4 h-4" /> اسم المتجر</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="modal-input" placeholder="مثال: متجر الإلكترونيات" />
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5 block">وصف المتجر</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="modal-input resize-none" rows={3} placeholder="وصف موجز لمتجرك" />
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5 block">شعار المتجر (رابط صورة)</label>
          <input type="text" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} className="modal-input" placeholder="https://..." dir="ltr" />
          {logoUrl && <img src={logoUrl} alt="" className="w-20 h-20 rounded-xl object-cover mt-2 border border-gray-200 dark:border-gray-700" />}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><MapPin className="w-4 h-4" /> الولاية</label>
            <select value={wilaya} onChange={(e) => { setWilaya(e.target.value); setCommune(''); }} className="modal-input">
              {WILAYAS.map((w) => <option key={w.code} value={w.name}>{w.code} - {w.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5 block">البلدية</label>
            <select value={commune} onChange={(e) => setCommune(e.target.value)} className="modal-input">
              <option value="">اختر البلدية</option>
              {selectedWilaya?.communes.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><Palette className="w-4 h-4" /> لون المتجر</label>
          <div className="flex gap-2 flex-wrap">
            {['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'].map((color) => (
              <button key={color} type="button" onClick={() => setThemeColor(color)} className={`w-10 h-10 rounded-full border-2 transition-all ${themeColor === color ? 'border-gray-800 dark:border-white scale-110' : 'border-gray-200 dark:border-gray-600'}`} style={{ backgroundColor: color }} />
            ))}
          </div>
        </div>
        <button onClick={handleSave} disabled={saving} className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-xl px-6 py-3 transition-colors shadow-lg">
          {saving ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><Save className="w-5 h-5" /> {store ? 'حفظ التغييرات' : 'إنشاء المتجر'}</>}
        </button>
      </div>
    </div>
  );
}
