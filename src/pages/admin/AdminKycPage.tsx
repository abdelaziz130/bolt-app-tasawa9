import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, Clock, X, IdCard, User, Phone, ShieldCheck } from 'lucide-react';
import { getProfiles, updateKycStatus } from '@/lib/db';
import { useToast } from '@/contexts/ToastContext';
import { formatDate } from '@/lib/formatters';
import { KycImageGallery } from '@/components/admin/KycImageGallery';
import type { Profile, KycStatus } from '@/lib/types';

export function AdminKycPage() {
  const { showToast } = useToast();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<KycStatus | 'all'>('pending');
  const [selected, setSelected] = useState<Profile | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadData = async () => {
    try {
      const data = filter === 'all' ? await getProfiles({ role: 'merchant' }) : await getProfiles({ kycStatus: filter, role: 'merchant' });
      setProfiles(data);
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [filter]);

  const handleApprove = async (id: string) => {
    await updateKycStatus(id, 'approved');
    showToast('تمت الموافقة على التحقق', 'success');
    loadData();
    setSelected(null);
  };

  const handleReject = async (id: string) => {
    if (!rejectReason.trim()) return showToast('أدخل سبب الرفض', 'error');
    await updateKycStatus(id, 'rejected', rejectReason.trim());
    showToast('تم رفض الطلب', 'success');
    setRejectReason('');
    loadData();
    setSelected(null);
  };

  if (loading) return <div className="p-12 text-center"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" /></div>;

  const statusBadge = (status: KycStatus) => {
    const map = {
      unsubmitted: { label: 'لم يقدم', class: 'bg-gray-100 text-gray-600' },
      pending: { label: 'قيد المراجعة', class: 'bg-amber-100 text-amber-700' },
      approved: { label: 'موافق عليه', class: 'bg-emerald-100 text-emerald-700' },
      rejected: { label: 'مرفوض', class: 'bg-red-100 text-red-700' },
    };
    const m = map[status];
    return <span className={`text-xs px-2 py-1 rounded-full ${m.class}`}>{m.label}</span>;
  };

  const kycProfiles = profiles.filter((p) => p.kyc_status !== 'unsubmitted');

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">تحقق الهوية (KYC)</h1>
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {[
          { v: 'pending' as const, label: 'قيد المراجعة' },
          { v: 'approved' as const, label: 'موافق عليها' },
          { v: 'rejected' as const, label: 'مرفوضة' },
          { v: 'all' as const, label: 'الكل' },
        ].map((f) => (
          <button key={f.v} onClick={() => setFilter(f.v)} className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium ${filter === f.v ? 'bg-teal-600 text-white' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'}`}>{f.label}</button>
        ))}
      </div>

      <div className="space-y-3">
        {kycProfiles.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-12 text-center">
            <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">لا توجد طلبات</p>
          </div>
        ) : kycProfiles.map((p) => (
          <div key={p.id} className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => setSelected(p)}>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-bold text-gray-800 dark:text-white text-sm">{p.full_name}</span>
                  {statusBadge(p.kyc_status)}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400">
                  <span className="flex items-center gap-1"><User className="w-3 h-3" /> {p.email}</span>
                  <span className="flex items-center gap-1"><Phone className="w-3 h-3" /><span dir="ltr">{p.phone}</span></span>
                  <span className="flex items-center gap-1"><IdCard className="w-3 h-3" /> {p.national_id_number || '—'}</span>
                </div>
              </div>
              <div className="text-xs text-gray-400">{formatDate(p.created_at)}</div>
            </div>
          </div>
        ))}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => { setSelected(null); setRejectReason(''); }}>
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-gray-800 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-800 z-10">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">مراجعة KYC</h2>
              <button onClick={() => { setSelected(null); setRejectReason(''); }} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-gray-500">الاسم:</span> <span className="font-semibold text-gray-800 dark:text-white">{selected.full_name}</span></div>
                <div><span className="text-gray-500">الهاتف:</span> <span className="font-semibold text-gray-800 dark:text-white" dir="ltr">{selected.phone}</span></div>
                <div><span className="text-gray-500">البريد:</span> <span className="font-semibold text-gray-800 dark:text-white" dir="ltr">{selected.email}</span></div>
                <div><span className="text-gray-500">رقم البطاقة:</span> <span className="font-semibold text-gray-800 dark:text-white" dir="ltr">{selected.national_id_number}</span></div>
                <div><span className="text-gray-500">تاريخ الميلاد:</span> <span className="font-semibold text-gray-800 dark:text-white">{selected.date_of_birth ? formatDate(selected.date_of_birth) : '—'}</span></div>
              </div>

              {selected.kyc_rejection_reason && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                  <p className="text-xs text-red-600 dark:text-red-400">سبب الرفض السابق: {selected.kyc_rejection_reason}</p>
                </div>
              )}

              <KycImageGallery user={selected}>
                {selected.kyc_status === 'pending' && (
                  <button
                    onClick={() => handleApprove(selected.id)}
                    className="mt-2 w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl py-4 text-base shadow-lg ring-4 ring-emerald-100 dark:ring-emerald-900/40 transition-colors"
                  >
                    <ShieldCheck className="w-6 h-6" /> التحقق من الحساب
                  </button>
                )}
              </KycImageGallery>

              {selected.kyc_status === 'pending' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">سبب الرفض (مطلوب للرفض)</label>
                    <input type="text" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} className="modal-input" placeholder="مثال: الصور غير واضحة" />
                  </div>
                  <button onClick={() => handleReject(selected.id)} className="w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl py-3"><XCircle className="w-5 h-5" /> رفض الطلب</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
