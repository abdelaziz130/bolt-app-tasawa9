import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, User, Phone, Store, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';

export function SignupPage() {
  const { signUp } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return showToast('أدخل الاسم الكامل', 'error');
    if (!phone.trim()) return showToast('أدخل رقم الهاتف', 'error');
    if (password.length < 6) return showToast('كلمة المرور يجب أن تكون 6 أحرف على الأقل', 'error');

    setLoading(true);
    const { error } = await signUp(email, password, fullName, phone, 'customer');
    setLoading(false);
    if (error) {
      showToast(error, 'error');
    } else {
      showToast('تم إنشاء الحساب بنجاح', 'success');
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 to-cyan-100 dark:from-slate-950 dark:to-slate-900 px-4 py-8">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center shadow-lg">
            <Store className="w-5 h-5 text-white" />
          </div>
          <span className="text-2xl font-bold text-gray-800 dark:text-white">تسوق | Tasawa9</span>
        </Link>

        <div className="rounded-2xl bg-white dark:bg-slate-800 shadow-xl p-8">
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white text-center mb-2">إنشاء حساب</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center mb-6">سجّل الآن لتتصفح وتشتري المنتجات</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><User className="w-4 h-4" /> الاسم الكامل</label>
              <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required className="modal-input" placeholder="الاسم الكامل" />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><Phone className="w-4 h-4" /> رقم الهاتف</label>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required dir="ltr" className="modal-input text-right" placeholder="06 00 00 00 00" />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><Mail className="w-4 h-4" /> البريد الإلكتروني</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required dir="ltr" className="modal-input text-right" placeholder="example@email.com" />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"><Lock className="w-4 h-4" /> كلمة المرور</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required dir="ltr" className="modal-input text-right" placeholder="••••••••" />
            </div>
            <button type="submit" disabled={loading} className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-xl py-3 transition-colors shadow-lg">
              {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <>إنشاء الحساب <ArrowLeft className="w-5 h-5" /></>}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">لديك حساب؟{' '}
              <Link to="/login" className="text-teal-600 dark:text-teal-400 font-bold hover:underline">تسجيل الدخول</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
