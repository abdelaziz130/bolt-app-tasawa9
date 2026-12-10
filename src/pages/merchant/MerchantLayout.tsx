import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useEffect, useState, type ReactNode } from 'react';
import { Store, Package, ShoppingCart, LayoutDashboard, LogOut } from 'lucide-react';
import { getPlatformSettings } from '@/lib/db';
import type { KycMode } from '@/lib/types';

const NAV = [
  { to: '/merchant', label: 'لوحة التحكم', icon: LayoutDashboard },
  { to: '/merchant/products', label: 'المنتجات', icon: Package },
  { to: '/merchant/orders', label: 'الطلبات', icon: ShoppingCart },
  { to: '/merchant/store', label: 'إعداد المتجر', icon: Store },
];

export function MerchantLayout({ children }: { children: ReactNode }) {
  const { profile, signOut, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [kycMode, setKycMode] = useState<KycMode | null>(null);
  const [modeLoading, setModeLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getPlatformSettings().then((data) => {
      if (!active) return;
      setKycMode(data?.kyc_mode ?? 'mandatory');
      setModeLoading(false);
    }).catch(() => {
      if (!active) return;
      setKycMode('mandatory');
      setModeLoading(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (loading || modeLoading) return;
    if (!profile) { navigate('/login'); return; }
    if (profile.role === 'super_admin') { navigate('/admin'); return; }
    if (kycMode === 'mandatory' && profile.kyc_status !== 'approved') { navigate('/kyc'); return; }
  }, [profile, loading, modeLoading, kycMode, navigate]);

  if (loading || modeLoading || !profile) {
    return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" /></div>;
  }

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex" dir="rtl">
      <aside className="w-64 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex-col fixed lg:flex h-screen z-30 hidden lg:flex">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <Link to="/" className="flex items-center gap-2">
            <Store className="w-7 h-7 text-teal-600" />
            <span className="text-lg font-bold text-gray-800 dark:text-white">تسوق</span>
          </Link>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {NAV.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link key={item.to} to={item.to} className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${active ? 'bg-teal-600 text-white' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
                <item.icon className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <div className="px-4 py-2 mb-2">
            <p className="text-xs text-gray-400">مرحباً</p>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">{profile.full_name}</p>
          </div>
          <button onClick={handleSignOut} className="flex items-center gap-2 w-full px-4 py-2.5 rounded-xl text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
            <LogOut className="w-4 h-4" /> تسجيل الخروج
          </button>
        </div>
      </aside>

      <div className="flex-1 overflow-x-hidden">
        <div className="lg:hidden bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 flex items-center justify-between sticky top-0 z-20">
          <Link to="/" className="flex items-center gap-2">
            <Store className="w-6 h-6 text-teal-600" />
            <span className="font-bold text-gray-800 dark:text-white">تسوق</span>
          </Link>
          <div className="flex gap-2">
            {NAV.map((item) => (
              <Link key={item.to} to={item.to} className={`p-2 rounded-lg ${location.pathname === item.to ? 'bg-teal-600 text-white' : 'text-gray-500'}`}>
                <item.icon className="w-5 h-5" />
              </Link>
            ))}
            <button onClick={handleSignOut} className="p-2 text-red-500"><LogOut className="w-5 h-5" /></button>
          </div>
        </div>
        <div className="p-4 md:p-8 max-w-6xl mx-auto">{children}</div>
      </div>
    </div>
  );
}
