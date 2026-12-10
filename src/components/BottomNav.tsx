import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Home, LayoutGrid, PlayCircle, User } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const NAV_ITEM_BASE = 'flex flex-col items-center justify-center gap-1 flex-1 h-full transition-colors';
const NAV_ITEM_IDLE = 'text-gray-400 dark:text-gray-500 hover:text-teal-600 dark:hover:text-teal-400';
const NAV_ITEM_ACTIVE = 'text-teal-600 dark:text-teal-400';

export function BottomNav() {
  const { isAuthed, profile } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const profileTarget = !isAuthed ? '/login' : profile?.role === 'super_admin' ? '/admin' : '/profile';
  const profileActive = pathname === '/profile' || pathname === '/login';

  return (
    <nav className="mobile-bottom-nav fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
      <div className="flex items-center justify-around h-16">
        <NavItem to="/" label="الرئيسية" icon={<Home className="w-5 h-5" />} />
        <NavItem to="/products" label="الأقسام" icon={<LayoutGrid className="w-5 h-5" />} />
        <NavItem to="/reels" label="ريلز" icon={<PlayCircle className="w-5 h-5" />} />
        <button
          onClick={() => navigate(profileTarget)}
          className={`${NAV_ITEM_BASE} ${profileActive ? NAV_ITEM_ACTIVE : NAV_ITEM_IDLE}`}
        >
          <User className="w-5 h-5" />
          <span className="text-[10px] font-medium">الملف الشخصي</span>
        </button>
      </div>
    </nav>
  );
}

function NavItem({ to, label, icon }: { to: string; label: string; icon: React.ReactNode }) {
  return (
    <NavLink to={to} end={to === '/'} className={({ isActive }) => `${NAV_ITEM_BASE} ${isActive ? NAV_ITEM_ACTIVE : NAV_ITEM_IDLE}`}>
      {icon}
      <span className="text-[10px] font-medium">{label}</span>
    </NavLink>
  );
}
