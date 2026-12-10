import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Upload, CheckCircle, Clock, XCircle, ArrowLeft, IdCard, Camera, EyeOff } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { submitKyc, uploadKycDocument, getPlatformSettings } from '@/lib/db';
import type { KycMode } from '@/lib/types';

export function KycPage() {
  const { profile, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [nationalId, setNationalId] = useState('');
  const [dob, setDob] = useState('');
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [kycMode, setKycMode] = useState<KycMode>('mandatory');
  const [modeLoading, setModeLoading] = useState(true);

  useEffect(() => {
    getPlatformSettings().then((data) => {
      if (data) setKycMode(data.kyc_mode || (data.is_kyc_required ? 'mandatory' : 'disabled'));
      setModeLoading(false);
    }).catch(() => setModeLoading(false));
  }, []);

  if (!profile) {
    navigate('/login');
    return null;
  }

  const kycStatus = profile.kyc_status;
  const isOptional = kycMode === 'optional';
  const isDisabled = kycMode === 'disabled';

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>, setter: (f: File) => void) => {
    const file = e.target.files?.[0];
    if (file) setter(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nationalId.trim()) return showToast('أدخل رقم بطاقة التعريف', 'error');
    if (!dob) return showToast('أدخل تاريخ الميلاد', 'error');
    if (!frontFile || !backFile || !selfieFile) return showToast('ارفع جميع الوثائق المطلوبة', 'error');

    setSubmitting(true);
    try {
      const [frontUrl, backUrl, selfieUrl] = await Promise.all([
        uploadKycDocument(profile.id, frontFile, 'front'),
        uploadKycDocument(profile.id, backFile, 'back'),
        uploadKycDocument(profile.id, selfieFile, 'selfie'),
      ]);

      await submitKyc(profile.id, {
        national_id_number: nationalId.trim(),
        date_of_birth: dob,
        id_card_front_url: frontUrl,
        id_card_back_url: backUrl,
        selfie_url: selfieUrl,
      });

      await refreshProfile();
      showToast('تم إرسال طلب التحقق بنجاح', 'success');
    } catch {
      showToast('حدث خطأ أثناء رفع الوثائق', 'error');
    }
    setSubmitting(false);
  };

  if (modeLoading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" /></div>;
  }

  // Disabled mode: hide KYC UI entirely
  if (isDisabled) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-950 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-800 shadow-xl p-8 text-center">
          <EyeOff className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-800 dark:text-white mb-2">نظام التحقق غير متاح</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">تم إيقاف نظام توثيق الهوية حالياً. يمكنك نشر منتجاتك مباشرة دون الحاجة للتحقق.</p>
          <button onClick={() => navigate('/merchant/store')} className="bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl px-6 py-3 transition-colors">إعداد متجري</button>
        </div>
      </div>
    );
  }

  if (kycStatus === 'pending') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-950 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-800 shadow-xl p-8 text-center">
          <Clock className="w-16 h-16 text-amber-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-800 dark:text-white mb-2">طلبك قيد المراجعة</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">يتم مراجعة وثائقك من قبل فريق الإدارة. سيتم إشعارك فور الموافقة.</p>
        </div>
      </div>
    );
  }

  if (kycStatus === 'approved') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-950 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-800 shadow-xl p-8 text-center">
          <CheckCircle className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-800 dark:text-white mb-2">تم التحقق من هويتك</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">يمكنك الآن إنشاء متجرك وبدء البيع على المنصة.</p>
          <button onClick={() => navigate('/merchant/store')} className="bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl px-6 py-3 transition-colors">إعداد متجري</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <button onClick={() => navigate('/profile')} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-4">
          <ArrowLeft className="w-4 h-4 rotate-180" /> العودة
        </button>

        <div className="rounded-2xl bg-white dark:bg-slate-800 shadow-xl overflow-hidden">
          <div className="bg-gradient-to-l from-teal-600 to-cyan-600 text-white p-6">
            <ShieldCheck className="w-10 h-10 mb-2" />
            <h1 className="text-2xl font-bold">التحقق من الهوية (KYC)</h1>
            <p className="text-sm text-white/90 mt-1">
              {isOptional
                ? 'توثيق هويتك اختياري — يساعدك على بناء ثقة العملاء والحصول على علامة التوثيق'
                : 'لتتمكن من نشر منتجاتك، يجب التحقق من هويتك أولاً'}
            </p>
          </div>

          {kycStatus === 'rejected' && (
            <div className="m-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
              <div className="flex items-center gap-2 mb-1">
                <XCircle className="w-5 h-5 text-red-500" />
                <span className="font-bold text-red-700 dark:text-red-300 text-sm">تم رفض طلبك السابق</span>
              </div>
              <p className="text-xs text-red-600 dark:text-red-400">{profile.kyc_rejection_reason || 'الوثائق غير واضحة'}</p>
            </div>
          )}

          {isOptional && kycStatus === 'unsubmitted' && (
            <div className="m-6 p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-xs text-blue-700 dark:text-blue-300">
              يمكنك نشر منتجاتك الآن دون توثيق. لكن التوثيق يمنحك علامة "تاجر موثّق" التي تزيد ثقة العملاء.
            </div>
          )}

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><IdCard className="w-4 h-4" /> رقم بطاقة التعريف</label>
                <input type="text" value={nationalId} onChange={(e) => setNationalId(e.target.value)} className="modal-input" placeholder="رقم البطاقة" dir="ltr" />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5 block">تاريخ الميلاد</label>
                <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="modal-input" dir="ltr" />
              </div>
            </div>

            <div className="space-y-3">
              <FileUpload label="صورة بطاقة التعريف (الوجه)" icon={<IdCard className="w-5 h-5" />} file={frontFile} onChange={(e) => handleFile(e, setFrontFile)} />
              <FileUpload label="صورة بطاقة التعريف (الظهر)" icon={<IdCard className="w-5 h-5" />} file={backFile} onChange={(e) => handleFile(e, setBackFile)} />
              <FileUpload label="صورة شخصية (سيلفي)" icon={<Camera className="w-5 h-5" />} file={selfieFile} onChange={(e) => handleFile(e, setSelfieFile)} />
            </div>

            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-xs text-amber-700 dark:text-amber-300">
              تأكد من وضوح الصور وأن جميع البيانات مقروءة. سيتم رفض الطلب إذا كانت الوثائق غير واضحة.
            </div>

            <button type="submit" disabled={submitting} className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-xl py-3.5 transition-colors shadow-lg">
              {submitting ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><ShieldCheck className="w-5 h-5" /> إرسال طلب التحقق</>}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function FileUpload({ label, icon, file, onChange }: { label: string; icon: React.ReactNode; file: File | null; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">{icon} {label}</label>
      <label className="flex items-center justify-center gap-2 w-full p-4 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 hover:border-teal-500 cursor-pointer transition-colors">
        {file ? <><CheckCircle className="w-5 h-5 text-emerald-500" /> <span className="text-sm text-gray-700 dark:text-gray-300">{file.name}</span></> : <><Upload className="w-5 h-5 text-gray-400" /> <span className="text-sm text-gray-400">اختر ملفاً</span></>}
        <input type="file" accept="image/*" onChange={onChange} className="hidden" />
      </label>
    </div>
  );
}
