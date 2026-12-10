import { useEffect, useState } from 'react';
import { X, Megaphone } from 'lucide-react';
import { getActiveAnnouncements } from '@/lib/db';
import { useAuth } from '@/contexts/AuthContext';
import type { Announcement } from '@/lib/types';

const DISMISS_KEY = 'tasawa9-dismissed-announcements';

export function AnnouncementBanner() {
  const { profile } = useAuth();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);

  useEffect(() => {
    getActiveAnnouncements().then(setAnnouncements).catch(() => { /* ignore */ });
    try {
      const saved = localStorage.getItem(DISMISS_KEY);
      if (saved) setDismissed(JSON.parse(saved));
    } catch { /* ignore */ }
  }, []);

  const dismiss = (id: string) => {
    const updated = [...dismissed, id];
    setDismissed(updated);
    try { localStorage.setItem(DISMISS_KEY, JSON.stringify(updated)); } catch { /* ignore */ }
  };

  const isVisible = (a: Announcement): boolean => {
    if (dismissed.includes(a.id)) return false;
    if (a.target_audience === 'all') return true;
    if (a.target_audience === 'merchants') return profile?.role === 'merchant' || profile?.role === 'super_admin';
    if (a.target_audience === 'customers') return profile?.role === 'customer' || !profile;
    return false;
  };

  const visible = announcements.filter(isVisible);
  if (visible.length === 0) return null;
  const latest = visible[0];

  return (
    <div className="relative flex items-center gap-3 bg-gradient-to-r from-teal-600 to-cyan-600 px-4 py-3 text-white" dir="rtl">
      <Megaphone className="h-5 w-5 flex-shrink-0" />
      <p className="flex-1 text-sm font-medium">{latest.message}</p>
      <button onClick={() => dismiss(latest.id)} className="rounded-lg p-1 transition-colors hover:bg-white/20" aria-label="إغلاق">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
