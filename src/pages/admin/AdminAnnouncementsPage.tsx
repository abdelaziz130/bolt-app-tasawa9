import { useEffect, useState } from 'react';
import { Megaphone, Plus, Trash2, X, Loader2, Users, Store, UserCircle } from 'lucide-react';
import { getAllAnnouncements, createAnnouncement, deleteAnnouncement, updateAnnouncement } from '@/lib/db';
import { useToast } from '@/contexts/ToastContext';
import { formatDate } from '@/lib/formatters';
import type { Announcement, AnnouncementAudience } from '@/lib/types';

const AUDIENCE_OPTIONS: Array<{ value: AnnouncementAudience; label: string; icon: typeof Users }> = [
  { value: 'all', label: 'جميع المستخدمين', icon: Users },
  { value: 'merchants', label: 'التجار فقط', icon: Store },
  { value: 'customers', label: 'المشترين فقط', icon: UserCircle },
];

export function AdminAnnouncementsPage() {
  const { showToast } = useToast();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState<AnnouncementAudience>('all');
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    try {
      setAnnouncements(await getAllAnnouncements());
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) { showToast('أدخل نص الإشعار', 'error'); return; }
    setSaving(true);
    try {
      await createAnnouncement({ message: message.trim(), target_audience: audience });
      showToast('تم نشر الإشعار', 'success');
      setMessage(''); setAudience('all'); setShowForm(false);
      loadData();
    } catch (error) {
      console.error('announcement create failed', error);
      showToast('تعذر نشر الإشعار', 'error');
    } finally { setSaving(false); }
  };

  const handleToggle = async (a: Announcement) => {
    try {
      await updateAnnouncement(a.id, { is_active: !a.is_active });
      loadData();
      showToast(a.is_active ? 'تم إيقاف الإشعار' : 'تم تفعيل الإشعار', 'success');
    } catch (error) {
      console.error('announcement toggle failed', error);
      showToast('تعذر تحديث الحالة', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('حذف هذا الإشعار نهائياً؟')) return;
    try {
      await deleteAnnouncement(id);
      setAnnouncements((current) => current.filter((a) => a.id !== id));
      showToast('تم حذف الإشعار', 'success');
    } catch (error) {
      console.error('announcement delete failed', error);
      showToast('تعذر حذف الإشعار', 'error');
    }
  };

  if (loading) return <div className="p-12 text-center"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" /></div>;

  return (
    <div dir="rtl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-800 dark:text-white"><Megaphone className="h-6 w-6" /> مركز الإشعارات</h1>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700">
          <Plus className="h-4 w-4" /> إشعار جديد
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mb-6 space-y-4 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800 animate-slide-down">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-800 dark:text-white">إنشاء إشعار جديد</h2>
            <button type="button" onClick={() => setShowForm(false)} className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700"><X className="h-5 w-5 text-gray-500" /></button>
          </div>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">نص الإشعار</span>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} className="modal-input" placeholder="اكتب رسالتك هنا..." required />
          </label>
          <div>
            <span className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">الجمهور المستهدف</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {AUDIENCE_OPTIONS.map((opt) => (
                <button key={opt.value} type="button" onClick={() => setAudience(opt.value)} className={`flex items-center gap-2 rounded-xl border-2 p-3 transition-all ${audience === opt.value ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/20' : 'border-gray-200 dark:border-gray-700'}`}>
                  <opt.icon className={`h-5 w-5 ${audience === opt.value ? 'text-teal-600' : 'text-gray-400'}`} />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
          <button disabled={saving} className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 font-bold text-white transition hover:bg-teal-700 disabled:opacity-50">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Megaphone className="h-4 w-4" />} نشر الإشعار
          </button>
        </form>
      )}

      <div className="space-y-3">
        {announcements.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-12 text-center">
            <Megaphone className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">لا توجد إشعارات</p>
          </div>
        ) : announcements.map((a) => {
          const audienceLabel = AUDIENCE_OPTIONS.find((o) => o.value === a.target_audience);
          return (
            <div key={a.id} className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4">
              <div className="flex items-start gap-3">
                <div className={`flex-1 ${!a.is_active ? 'opacity-50' : ''}`}>
                  <p className="text-sm font-medium text-gray-800 dark:text-white">{a.message}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-400">
                    <span className="flex items-center gap-1">{audienceLabel && <audienceLabel.icon className="h-3 w-3" />} {audienceLabel?.label}</span>
                    <span>·</span>
                    <span>{formatDate(a.created_at)}</span>
                    <span className={`rounded-full px-2 py-0.5 ${a.is_active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-gray-100 text-gray-500'}`}>{a.is_active ? 'نشط' : 'متوقف'}</span>
                  </div>
                </div>
                <div className="flex flex-shrink-0 gap-2">
                  <button onClick={() => handleToggle(a)} className={`rounded-lg px-3 py-1.5 text-xs font-medium ${a.is_active ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'}`}>
                    {a.is_active ? 'إيقاف' : 'تفعيل'}
                  </button>
                  <button onClick={() => handleDelete(a.id)} className="rounded-lg bg-red-100 px-3 py-1.5 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-300">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
