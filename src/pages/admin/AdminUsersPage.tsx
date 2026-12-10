import { useEffect, useState } from 'react';
import { Users, Ban, CheckCircle, Trash2, Download } from 'lucide-react';
import { getProfiles, updateProfile, deleteProfile, exportToCsv } from '@/lib/db';
import { useToast } from '@/contexts/ToastContext';
import { formatDate } from '@/lib/formatters';
import { AdminUserDrawer } from '@/pages/admin/AdminUserDrawer';
import type { Profile, UserRole } from '@/lib/types';

const roleLabels: Record<UserRole, string> = { customer: 'مشتري', merchant: 'تاجر', super_admin: 'مدير عام' };

export function AdminUsersPage() {
  const { showToast } = useToast();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<UserRole | 'all'>('all');
  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);

  const loadData = async () => {
    try {
      const data = await getProfiles();
      setProfiles(data);
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const toggleSuspend = async (p: Profile) => {
    await updateProfile(p.id, { is_suspended: !p.is_suspended });
    showToast(p.is_suspended ? 'تم تفعيل المستخدم' : 'تم تعليق المستخدم', 'success');
    loadData();
  };

  const handleDelete = async (p: Profile) => {
    if (!window.confirm(`حذف حساب ${p.full_name} نهائياً؟`)) return;
    try {
      await deleteProfile(p.id);
      setProfiles((current) => current.filter((profile) => profile.id !== p.id));
      showToast('تم حذف الحساب', 'success');
    } catch (error) {
      console.error('admin profile deletion failed', error);
      showToast('تعذر حذف الحساب', 'error');
    }
  };

  if (loading) return <div className="p-12 text-center"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" /></div>;

  const filtered = filter === 'all' ? profiles : profiles.filter((p) => p.role === filter);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">إدارة المستخدمين</h1>
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        <button onClick={() => setFilter('all')} className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium ${filter === 'all' ? 'bg-teal-600 text-white' : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-400'}`}>الكل</button>
        {(Object.keys(roleLabels) as UserRole[]).map((r) => (
          <button key={r} onClick={() => setFilter(r)} className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium ${filter === r ? 'bg-teal-600 text-white' : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-400'}`}>{roleLabels[r]}</button>
        ))}
        <button onClick={() => exportToCsv('users.csv', filtered.map(({ id, created_at, updated_at, ...rest }) => rest))} disabled={filtered.length === 0} className="flex-shrink-0 flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50">
          <Download className="w-4 h-4" /> تصدير CSV
        </button>
      </div>
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 p-12 text-center">
            <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">لا يوجد مستخدمون</p>
          </div>
        ) : filtered.map((p) => (
          <div key={p.id} className="rounded-2xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => setSelectedUser(p)}>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-bold text-gray-800 dark:text-white text-sm">{p.full_name}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">{roleLabels[p.role]}</span>
                  {p.is_suspended && <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">معلق</span>}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400">
                  <span dir="ltr">{p.email}</span>
                  <span dir="ltr">{p.phone}</span>
                  <span>{formatDate(p.created_at)}</span>
                </div>
              </div>
              {p.role !== 'super_admin' && (
                <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                  <button onClick={() => toggleSuspend(p)} className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium ${p.is_suspended ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'}`}>
                    {p.is_suspended ? <><CheckCircle className="w-4 h-4" /> تفعيل</> : <><Ban className="w-4 h-4" /> تعليق</>}
                  </button>
                  <button onClick={() => handleDelete(p)} className="flex items-center gap-1.5 rounded-xl bg-red-100 px-3 py-2 text-sm font-medium text-red-700 dark:bg-red-900/30 dark:text-red-300">
                    <Trash2 className="h-4 w-4" /> حذف
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {selectedUser && (
        <AdminUserDrawer user={selectedUser} onClose={() => setSelectedUser(null)} onUpdated={loadData} />
      )}
    </div>
  );
}
