import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Search, Menu, X, Store, Palette, Check, Package, User, LogOut, Phone, Download, Sun, Moon } from 'lucide-react';
import { useTheme, type AccentName } from '@/contexts/ThemeContext';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import { ContactUsModal } from '@/components/ContactUsModal';
import { getPlatformSettings } from '@/lib/db';
import type { KycMode } from '@/lib/types';

export function Header() {
  const { accent, setAccent, mode, toggleMode, accents } = useTheme();
  const { totalItems } = useCart();
  const { isAuthed, profile, signOut } = useAuth();
  const { canInstall, installed, install } = usePwaInstall();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [kycMode, setKycMode] = useState<KycMode>('mandatory');

  useEffect(() => {
    getPlatformSettings().then((data) => {
      if (data?.kyc_mode) setKycMode(data.kyc_mode);
    }).catch(() => { /* keep default */ });
  }, []);


  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setMobileMenuOpen(false);
    }
  };

  const handleInstallApp = async () => {
    setMobileMenuOpen(false);
    if (canInstall) {
      await install();
      return;
    }
    showToast('لتثبيت التطبيق، اختر "إضافة إلى الشاشة الرئيسية" من قائمة المتصفح', 'info');
  };

  const dashboardLink = profile?.role === 'super_admin' ? '/admin' : profile?.role === 'merchant' ? '/merchant' : null;

  return (
    <>
      <header className={`sticky top-0 z-50 transition-all duration-300 ${scrolled ? 'bg-white/95 dark:bg-slate-950/95 backdrop-blur-md shadow-lg' : 'bg-white dark:bg-slate-950'}`}>
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between h-16 gap-4">
            {/* Logo + compact badge */}
            <Link to="/" className="flex items-center gap-2 flex-shrink-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center shadow-lg">
                <Store className="w-5 h-5 text-white" />
              </div>
              <span className="px-2.5 py-1 rounded-lg border-2 border-teal-600 dark:border-teal-500 text-teal-600 dark:text-teal-400 text-sm font-bold tracking-wide">تسوق</span>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-1">
              <NavLink to="/" label="الرئيسية" />
              <NavLink to="/products" label="المنتجات" />
              <NavLink to="/track" label="تتبع الطلب" />
            </nav>

            {/* Actions */}
            <div className="flex items-center gap-1.5">
              <button onClick={() => setSearchOpen((v) => !v)} className="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300 transition-colors" aria-label="بحث">
                {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
              </button>

              {/* Dark mode toggle */}
              <button onClick={toggleMode} className="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300 transition-colors" aria-label="تبديل الوضع">
                {mode === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              {/* Accent color picker */}
              <div className="relative">
                <button onClick={() => setThemeMenuOpen((v) => !v)} className="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300 transition-colors" aria-label="اختر اللون">
                  <Palette className="w-5 h-5" />
                </button>
                {themeMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setThemeMenuOpen(false)} />
                    <div className="absolute left-0 mt-2 w-56 rounded-2xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 shadow-2xl z-20 overflow-hidden animate-slide-down">
                      <div className="p-2">
                        <p className="px-3 py-2 text-xs font-semibold text-gray-400">اختر لون المظهر</p>
                        {accents.map((a) => (
                          <button key={a.name} onClick={() => { setAccent(a.name as AccentName); setThemeMenuOpen(false); }} className={`flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-sm transition-colors ${accent === a.name ? 'bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-300 font-semibold' : 'hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300'}`}>
                            <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full border border-gray-200 dark:border-gray-600" style={{ backgroundColor: a.primary }} />{a.label}</span>
                            {accent === a.name && <Check className="w-4 h-4" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <Link to="/cart" className="relative p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300 transition-colors" aria-label="السلة">
                <ShoppingCart className="w-5 h-5" />
                {totalItems > 0 && <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-md">{totalItems}</span>}
              </Link>

              {isAuthed ? (
                <div className="relative">
                  <button onClick={() => setUserMenuOpen((v) => !v)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-800 dark:bg-slate-700 text-white text-sm font-semibold hover:bg-gray-700 dark:hover:bg-slate-600 transition-colors">
                    <User className="w-4 h-4" />
                    <span className="hidden sm:inline truncate max-w-[80px]">{profile?.full_name?.split(' ')[0]}</span>
                  </button>
                  {userMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
                      <div className="absolute left-0 mt-2 w-56 rounded-2xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 shadow-2xl z-20 overflow-hidden animate-slide-down">
                        {dashboardLink && (
                          <Link to={dashboardLink} onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700">
                            <Package className="w-4 h-4" /> لوحة التحكم
                          </Link>
                        )}
                        {profile?.role === 'merchant' && kycMode !== 'disabled' && profile.kyc_status !== 'approved' && (
                          <Link to="/kyc" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20">
                            <Store className="w-4 h-4" /> إكمال التحقق
                          </Link>
                        )}
                        <Link to="/profile" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-4 py-3 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700">
                          <User className="w-4 h-4" /> ملفي الشخصي
                        </Link>
                        <button onClick={async () => { await signOut(); setUserMenuOpen(false); navigate('/'); }} className="flex items-center gap-2 w-full px-4 py-3 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20">
                          <LogOut className="w-4 h-4" /> تسجيل الخروج
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <Link to="/login" className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-800 dark:bg-slate-700 text-white text-sm font-semibold hover:bg-gray-700 dark:hover:bg-slate-600 transition-colors">
                  تسجيل الدخول
                </Link>
              )}

              <button onClick={() => setMobileMenuOpen((v) => !v)} className="md:hidden p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300" aria-label="القائمة">
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Toggleable search bar */}
          {searchOpen && (
            <div className="pb-4 animate-slide-down">
              <form onSubmit={handleSearch} className="relative">
                <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="ابحث عن المنتجات..." autoFocus className="w-full rounded-xl border-2 border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-800 dark:text-white px-4 py-3 text-sm focus:outline-none focus:border-teal-500 transition-colors" />
                <button type="submit" className="absolute left-2 top-1/2 -translate-y-1/2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors">بحث</button>
              </form>
            </div>
          )}

          {/* Mobile menu with Contact Us */}
          {mobileMenuOpen && (
            <nav className="md:hidden flex flex-col gap-1 pb-4 animate-slide-down">
              <MobileNavLink to="/" label="الرئيسية" onClick={() => setMobileMenuOpen(false)} />
              <MobileNavLink to="/products" label="المنتجات" onClick={() => setMobileMenuOpen(false)} />
              <MobileNavLink to="/track" label="تتبع الطلب" onClick={() => setMobileMenuOpen(false)} />
              {!installed && (
                <button onClick={handleInstallApp} className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-900/20 transition-colors text-right">
                  <Download className="w-4 h-4" /> تثبيت التطبيق
                </button>
              )}
              <button onClick={() => { setContactOpen(true); setMobileMenuOpen(false); }} className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors text-right">
                <Phone className="w-4 h-4" /> تواصل معنا
              </button>
              {!isAuthed && <MobileNavLink to="/login" label="تسجيل الدخول" onClick={() => setMobileMenuOpen(false)} />}
              {!isAuthed && <MobileNavLink to="/signup" label="إنشاء حساب" onClick={() => setMobileMenuOpen(false)} />}
            </nav>
          )}
        </div>
      </header>
      <ContactUsModal open={contactOpen} onClose={() => setContactOpen(false)} />
    </>
  );
}

function NavLink({ to, label }: { to: string; label: string }) {
  return <Link to={to} className="px-4 py-2 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-teal-600 dark:hover:text-teal-400 transition-colors">{label}</Link>;
}

function MobileNavLink({ to, label, onClick }: { to: string; label: string; onClick: () => void }) {
  return <Link to={to} onClick={onClick} className="px-4 py-3 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">{label}</Link>;
}
