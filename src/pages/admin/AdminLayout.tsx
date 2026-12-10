import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useEffect, type ReactNode } from 'react';
import { Shield, Users, Store, Package, ShoppingCart, LogOut, LayoutDashboard, CheckCircle, Settings, UserCog, AlertTriangle, Megaphone, Image } from 'lucide-react';

const NAV = [
  { to: '/admin', label: 'لوحة التحكم', icon: LayoutDashboard },
  { to: '/admin/kyc', label: 'تحقق الهوية', icon: CheckCircle },
  { to: '/admin/stores', label: 'المتاجر', icon: Store },
  { to: '/admin/users', label: 'المستخدمون', icon: Users },
  { to: '/admin/orders', label: 'الطلبات', icon: ShoppingCart },
  { to: '/admin/disputes', label: 'النزاعات', icon: AlertTriangle },
  { to: '/admin/products', label: 'المنتجات', icon: Package },
  { to: '/admin/announcements', label: 'الإشعارات', icon: Megaphone },
  { to: '/admin/ads', label: 'الإعلانات', icon: Image },
  { to: '/admin/settings', label: 'إعدادات المنصة', icon: Settings },
  { to: '/admin/profile', label: 'حساب المدير', icon: UserCog },
];

export function AdminLayout({ children }: { children: ReactNode }) {
  const { profile, signOut, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (loading) return;
    if (!profile) return;
    if (profile.role !== 'super_admin') {
      if (profile.role === 'merchant') navigate('/merchant');
      else navigate('/');
      return;
    }
  }, [profile, loading, navigate]);

  if (loading || !profile) {
    return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" /></div>;
  }

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex" dir="rtl">
      <aside className="w-64 bg-gray-900 flex-col fixed lg:flex h-screen z-30 hidden lg:flex">
        <div className="p-6 border-b border-gray-800">
          <Link to="/" className="flex items-center gap-2">
            <Shield className="w-7 h-7 text-teal-400" />
            <div>
              <span className="text-lg font-bold text-white block">تسوق</span>
              <span className="text-xs text-gray-400">مركز التحكم</span>
            </div>
          </Link>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {NAV.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link key={item.to} to={item.to} className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${active ? 'bg-teal-600 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}>
                <item.icon className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-gray-800">
          <div className="px-4 py-2 mb-2">
            <p className="text-xs text-gray-500">مرحباً</p>
            <p className="text-sm font-medium text-white truncate">{profile.full_name}</p>
          </div>
          <button onClick={handleSignOut} className="flex items-center gap-2 w-full px-4 py-2.5 rounded-xl text-sm text-red-400 hover:bg-red-900/20 transition-colors">
            <LogOut className="w-4 h-4" /> تسجيل الخروج
          </button>
        </div>
      </aside>

      <div className="flex-1 overflow-x-hidden">
        <div className="lg:hidden bg-gray-900 p-4 flex items-center justify-between sticky top-0 z-20">
          <Link to="/" className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-teal-400" />
            <span className="font-bold text-white">مركز التحكم</span>
          </Link>
          <div className="flex gap-1">
            {NAV.map((item) => (
              <Link key={item.to} to={item.to} className={`p-2 rounded-lg ${location.pathname === item.to ? 'bg-teal-600 text-white' : 'text-gray-400'}`}>
                <item.icon className="w-5 h-5" />
              </Link>
            ))}
            <button onClick={handleSignOut} className="p-2 text-red-400"><LogOut className="w-5 h-5" /></button>
          </div>
        </div>
        <div className="p-4 md:p-8 max-w-6xl mx-auto">{children}</div>
      </div>
    </div>
  );
}
