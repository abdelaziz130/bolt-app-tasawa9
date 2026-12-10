import { useEffect, useState } from 'react';
import { Mail, MessageCircle, Save, Palette, ShieldCheck, Loader2, Check, Percent, Sun, Moon, Lock, Unlock, EyeOff } from 'lucide-react';
import { getPlatformSettings, updatePlatformSettings } from '@/lib/db';
import { useToast } from '@/contexts/ToastContext';
import { useTheme, type AccentName } from '@/contexts/ThemeContext';
import type { PlatformSettings, KycMode } from '@/lib/types';

const KYC_MODES: Array<{ value: KycMode; label: string; desc: string; icon: typeof Lock }> = [
  { value: 'mandatory', label: 'إجباري', desc: 'لا يمكن نشر المنتجات إلا بعد اعتماد التحقق', icon: Lock },
  { value: 'optional', label: 'اختياري', desc: 'يمكن النشر فوراً، والتوثيق طوعي', icon: Unlock },
  { value: 'disabled', label: 'مُيقَف', desc: 'واجهة التحقق مخفية، النشر فوري للجميع', icon: EyeOff },
];

const ACCENT_TO_DB: Record<AccentName, string> = {
  cyan: 'royal',
  rose: 'gold',
  emerald: 'emerald',
  crimson: 'sunset',
  violet: 'cyber',
};

export function AdminSettingsPage() {
  const { showToast } = useToast();
  const { accent, setAccent, mode, setMode, accents } = useTheme();
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [kycMode, setKycMode] = useState<KycMode>('mandatory');
  const [commission, setCommission] = useState(5);
  const [loading, setLoading] = useState(true);
  const [savingContact, setSavingContact] = useState(false);
  const [savingKyc, setSavingKyc] = useState(false);
  const [savingAccent, setSavingAccent] = useState(false);
  const [savingCommission, setSavingCommission] = useState(false);

  useEffect(() => {
    getPlatformSettings().then((data) => {
      if (!data) { setLoading(false); return; }
      setSettings(data);
      setWhatsapp(data.whatsapp_number);
      setEmail(data.contact_email);
      setKycMode(data.kyc_mode || (data.is_kyc_required ? 'mandatory' : 'disabled'));
      setCommission(Number(data.commission_percentage));
    }).catch((error) => {
      console.error('platform settings load failed', error);
      showToast('تعذر تحميل الإعدادات', 'error');
    }).finally(() => setLoading(false));
  }, [showToast]);

  const saveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings || !whatsapp.trim() || !email.trim()) { showToast('أدخل رقم واتساب والبريد الإلكتروني', 'error'); return; }
    setSavingContact(true);
    try {
      await updatePlatformSettings(settings.id, { whatsapp_number: whatsapp.trim(), contact_email: email.trim() });
      showToast('تم حفظ إعدادات التواصل', 'success');
    } catch (error) {
      console.error('contact settings save failed', error);
      showToast('تعذر حفظ الإعدادات', 'error');
    } finally { setSavingContact(false); }
  };

  const changeKycMode = async (mode: KycMode) => {
    if (!settings) return;
    setSavingKyc(true);
    try {
      await updatePlatformSettings(settings.id, { kyc_mode: mode, is_kyc_required: mode === 'mandatory' });
      setKycMode(mode);
      const labels: Record<KycMode, string> = { mandatory: 'إجباري', optional: 'اختياري', disabled: 'مُيقَف' };
      showToast(`تم تعيين وضع التوثيق: ${labels[mode]}`, 'success');
    } catch (error) {
      console.error('kyc mode change failed', error);
      showToast('تعذر تحديث إعداد التوثيق', 'error');
    } finally { setSavingKyc(false); }
  };

  const saveCommission = async () => {
    if (!settings) return;
    if (commission < 0 || commission > 50) { showToast('العمولة يجب أن تكون بين 0 و 50%', 'error'); return; }
    setSavingCommission(true);
    try {
      await updatePlatformSettings(settings.id, { commission_percentage: commission });
      showToast('تم حفظ نسبة العمولة', 'success');
    } catch (error) {
      console.error('commission save failed', error);
      showToast('تعذر حفظ العمولة', 'error');
    } finally { setSavingCommission(false); }
  };

  const saveAccentDefault = async () => {
    if (!settings) return;
    setSavingAccent(true);
    try {
      await updatePlatformSettings(settings.id, { default_theme: ACCENT_TO_DB[accent] });
      showToast('تم حفظ اللون الافتراضي للمنصة', 'success');
    } catch (error) {
      console.error('accent default save failed', error);
      showToast('تعذر حفظ اللون', 'error');
    } finally { setSavingAccent(false); }
  };

  if (loading) return <div className="p-12 text-center"><div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" /></div>;

  return (
    <div className="max-w-2xl space-y-8" dir="rtl">
      <div><h1 className="text-2xl font-bold text-gray-800 dark:text-white">إعدادات المنصة</h1><p className="mt-1 text-sm text-gray-500">تحكم شامل في إعدادات المنصة</p></div>

      {/* Contact Settings */}
      <form onSubmit={saveContact} className="space-y-5 rounded-2xl border border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
        <h2 className="flex items-center gap-2 font-bold text-gray-800 dark:text-white"><MessageCircle className="h-5 w-5 text-emerald-500" /> معلومات التواصل</h2>
        <label className="block"><span className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">رقم واتساب</span><input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="modal-input" dir="ltr" placeholder="213555000000" /></label>
        <label className="block"><span className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">البريد الإلكتروني</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="modal-input" dir="ltr" placeholder="support@example.com" /></label>
        <button disabled={savingContact} className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 font-bold text-white transition hover:bg-teal-700 disabled:opacity-50">{savingContact ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} حفظ</button>
      </form>

      {/* KYC 3-State Mode */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
        <h2 className="flex items-center gap-2 font-bold text-gray-800 dark:text-white"><ShieldCheck className="h-5 w-5 text-blue-500" /> نظام توثيق الهوية (KYC)</h2>
        <p className="mt-2 text-sm text-gray-500">تحكم في سياسة نشر المنتجات والتحقق من هوية التجار.</p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {KYC_MODES.map((m) => (
            <button key={m.value} onClick={() => changeKycMode(m.value)} disabled={savingKyc || !settings} className={`flex flex-col items-start gap-1 rounded-xl border-2 p-4 text-right transition-all disabled:opacity-50 ${kycMode === m.value ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/20' : 'border-gray-200 dark:border-slate-700 hover:border-gray-300'}`}>
              <div className="flex items-center gap-2">
                <m.icon className={`h-5 w-5 ${kycMode === m.value ? 'text-teal-600' : 'text-gray-400'}`} />
                <span className={`text-sm font-bold ${kycMode === m.value ? 'text-teal-700 dark:text-teal-300' : 'text-gray-700 dark:text-gray-300'}`}>{m.label}</span>
                {kycMode === m.value && <Check className="mr-auto h-3 w-3 text-teal-600" />}
              </div>
              <p className="text-xs text-gray-400 mt-1">{m.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Commission Settings */}
      <div className="space-y-5 rounded-2xl border border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
        <h2 className="flex items-center gap-2 font-bold text-gray-800 dark:text-white"><Percent className="h-5 w-5 text-teal-500" /> عمولة المنصة</h2>
        <p className="text-sm text-gray-500">النسبة المئوية التي تخصمها المنصة من كل طلب مكتمل (بدون رسوم التوصيل).</p>
        <div className="flex items-center gap-4">
          <input type="number" min="0" max="50" step="0.5" value={commission} onChange={(e) => setCommission(Number(e.target.value))} className="modal-input w-24 text-center" dir="ltr" />
          <span className="text-lg font-bold text-gray-700 dark:text-gray-300">%</span>
        </div>
        <button onClick={saveCommission} disabled={savingCommission || !settings} className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 font-bold text-white transition hover:bg-teal-700 disabled:opacity-50">{savingCommission ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} حفظ العمولة</button>
      </div>

      {/* Theme Settings — Decoupled Accent + Mode */}
      <div className="space-y-5 rounded-2xl border border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-800">
        <h2 className="flex items-center gap-2 font-bold text-gray-800 dark:text-white"><Palette className="h-5 w-5 text-teal-500" /> المظهر والألوان</h2>

        {/* Dark/Light mode */}
        <div>
          <span className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">الوضع</span>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => setMode('light')} className={`flex items-center gap-2 rounded-xl border-2 p-3 transition-all ${mode === 'light' ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/20' : 'border-gray-200 dark:border-slate-700'}`}>
              <Sun className={`h-5 w-5 ${mode === 'light' ? 'text-teal-600' : 'text-gray-400'}`} />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">فاتح</span>
              {mode === 'light' && <Check className="mr-auto h-3 w-3 text-teal-600" />}
            </button>
            <button onClick={() => setMode('dark')} className={`flex items-center gap-2 rounded-xl border-2 p-3 transition-all ${mode === 'dark' ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/20' : 'border-gray-200 dark:border-slate-700'}`}>
              <Moon className={`h-5 w-5 ${mode === 'dark' ? 'text-teal-600' : 'text-gray-400'}`} />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">داكن</span>
              {mode === 'dark' && <Check className="mr-auto h-3 w-3 text-teal-600" />}
            </button>
          </div>
        </div>

        {/* Accent color */}
        <div>
          <span className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">لون المظهر</span>
          <p className="mb-3 text-xs text-gray-400">اللون الأساسي للأزرار والروابط والعناصر النشطة</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {accents.map((a) => (
              <button key={a.name} onClick={() => setAccent(a.name as AccentName)} className={`flex flex-col items-center gap-2 rounded-xl border-2 p-3 transition-all ${accent === a.name ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/20' : 'border-gray-200 dark:border-slate-700'}`}>
                <span className="h-6 w-6 rounded-full shadow-sm" style={{ backgroundColor: a.primary }} />
                <span className="text-[10px] font-medium text-gray-700 dark:text-gray-300 text-center">{a.label}</span>
              </button>
            ))}
          </div>
        </div>

        <button onClick={saveAccentDefault} disabled={savingAccent || !settings} className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 font-bold text-white transition hover:bg-teal-700 disabled:opacity-50">{savingAccent ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} تعيين كلون افتراضي للمنصة</button>
      </div>
    </div>
  );
}
