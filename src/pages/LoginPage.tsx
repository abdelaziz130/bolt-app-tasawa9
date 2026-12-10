import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, ArrowLeft, Store } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';

export function LoginPage() {
  const { signIn } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) {
      showToast(error, 'error');
    } else {
      showToast('مرحباً بك', 'success');
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 to-cyan-100 dark:from-gray-900 dark:to-gray-800 px-4">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 mb-8">
          <Store className="w-8 h-8 text-teal-600" />
          <span className="text-2xl font-bold text-gray-800 dark:text-white">تسوق | Tasawa9</span>
        </Link>

        <div className="rounded-2xl bg-white dark:bg-gray-800 shadow-xl p-8">
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white text-center mb-2">تسجيل الدخول</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center mb-6">ادخل إلى حسابك للمتابعة</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                <Mail className="w-4 h-4" /> البريد الإلكتروني
              </label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required dir="ltr" className="modal-input text-right" placeholder="example@email.com" />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                <Lock className="w-4 h-4" /> كلمة المرور
              </label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required dir="ltr" className="modal-input text-right" placeholder="••••••••" />
            </div>
            <button type="submit" disabled={loading} className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-xl py-3 transition-colors shadow-lg">
              {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <>دخول <ArrowLeft className="w-5 h-5" /></>}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700 text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              ليس لديك حساب؟{' '}
              <Link to="/signup" className="text-teal-600 dark:text-teal-400 font-bold hover:underline">إنشاء حساب جديد</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
