import { useState } from 'react';
import { ShieldCheck, LockKeyhole, UserRound, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/contexts/ToastContext';

const ADMIN_LOGIN_ERROR = 'بيانات الدخول غير صحيحة أو تعذر الاتصال بالخادم.';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      const baseUrl = import.meta.env.VITE_SUPABASE_URL;
      const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      if (!baseUrl || !anonKey) throw new Error('missing configuration');
      const response = await fetch(`${baseUrl}/functions/v1/admin-login`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${anonKey}`, apikey: anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const body: unknown = await response.json();
      if (!response.ok || typeof body !== 'object' || body === null || !('token_hash' in body) || typeof body.token_hash !== 'string') {
        throw new Error('invalid admin response');
      }
      const { error } = await supabase.auth.verifyOtp({ token_hash: body.token_hash, type: 'magiclink' });
      if (error) throw error;
      navigate('/admin', { replace: true });
    } catch (error) {
      console.error('admin login failed', error);
      showToast(ADMIN_LOGIN_ERROR, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-12 text-white" dir="rtl">
      <div className="mx-auto flex min-h-[80vh] max-w-md items-center justify-center">
        <section className="w-full rounded-3xl border border-slate-800 bg-slate-900 p-8 shadow-2xl shadow-black/30">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-400">
              <ShieldCheck className="h-9 w-9" />
            </div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-teal-400">TASAWA9 CONTROL</p>
            <h1 className="text-2xl font-bold">الدخول إلى مركز الإدارة</h1>
            <p className="mt-2 text-sm text-slate-400">هذه المساحة مخصصة لمدير المنصة فقط</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            <label className="block">
              <span className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300"><UserRound className="h-4 w-4" /> اسم المستخدم</span>
              <input value={username} onChange={(event) => setUsername(event.target.value)} required autoComplete="username" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-teal-500" dir="ltr" />
            </label>
            <label className="block">
              <span className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-300"><LockKeyhole className="h-4 w-4" /> كلمة المرور</span>
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-teal-500" dir="ltr" />
            </label>
            <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-500 py-3.5 font-bold text-white transition hover:bg-teal-400 disabled:opacity-50">
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-5 w-5" />} دخول آمن
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
