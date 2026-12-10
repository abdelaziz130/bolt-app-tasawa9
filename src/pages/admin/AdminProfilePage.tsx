import { useEffect, useState } from 'react';
import { UserCog, Mail, Phone, Lock, Save, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';

export function AdminProfilePage() {
  const { profile, refreshProfile, session } = useAuth();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingInfo, setSavingInfo] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setEmail(profile.email ?? '');
      setPhone(profile.phone);
    }
  }, [profile]);

  if (!profile) return null;

  const saveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) { showToast('الاسم ورقم الهاتف مطلوبان', 'error'); return; }
    setSavingInfo(true);
    try {
      if (email !== (profile.email ?? '')) {
        const { error: emailError } = await supabase.auth.updateUser({ email });
        if (emailError) throw emailError;
      }
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ full_name: fullName.trim(), phone: phone.trim(), email })
        .eq('id', profile.id);
      if (profileError) throw profileError;
      await refreshProfile();
      showToast('تم تحديث بيانات المدير', 'success');
    } catch (error) {
      console.error('admin profile update failed', error);
      showToast('تعذر تحديث البيانات', 'error');
    } finally { setSavingInfo(false); }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) { showToast('كلمة المرور يجب أن تكون 6 أحرف على الأقل', 'error'); return; }
    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword('');
      showToast('تم تغيير كلمة المرور', 'success');
    } catch (error) {
      console.error('admin password update failed', error);
      showToast('تعذر تغيير كلمة المرور', 'error');
    } finally { setSavingPassword(false); }
  };

  return (
    <div className="max-w-2xl space-y-8" dir="rtl">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-800 dark:text-white"><UserCog className="h-6 w-6" /> حساب المدير</h1>
        <p className="mt-1 text-sm text-gray-500">إدارة بياناتك الشخصية وكلمة المرور</p>
      </div>

      <form onSubmit={saveInfo} className="space-y-5 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
        <h2 className="font-bold text-gray-800 dark:text-white">البيانات الأساسية</h2>
        <label className="block">
          <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300"><UserCog className="h-4 w-4" /> الاسم الكامل</span>
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="modal-input" required />
        </label>
        <label className="block">
          <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300"><Mail className="h-4 w-4" /> البريد الإلكتروني</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="modal-input" dir="ltr" required />
        </label>
        <label className="block">
          <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300"><Phone className="h-4 w-4" /> رقم الهاتف</span>
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="modal-input" dir="ltr" required />
        </label>
        <button disabled={savingInfo} className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 font-bold text-white transition hover:bg-teal-700 disabled:opacity-50">
          {savingInfo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} حفظ البيانات
        </button>
      </form>

      <form onSubmit={savePassword} className="space-y-5 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
        <h2 className="font-bold text-gray-800 dark:text-white">تغيير كلمة المرور</h2>
        <label className="block">
          <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300"><Lock className="h-4 w-4" /> كلمة المرور الجديدة</span>
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="modal-input" dir="ltr" placeholder="••••••••" />
        </label>
        <button disabled={savingPassword} className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 font-bold text-white transition hover:bg-teal-700 disabled:opacity-50">
          {savingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />} تحديث كلمة المرور
        </button>
      </form>
    </div>
  );
}
