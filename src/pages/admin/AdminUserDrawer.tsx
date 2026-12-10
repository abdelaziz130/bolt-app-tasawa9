import { useEffect, useState } from 'react';
import {
  X, ShoppingBag, Package, ShieldCheck, Snowflake, Ban, Trash2, Bell,
  CheckCircle, XCircle, ChevronDown, AlertTriangle, Loader2,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import {
  updateProfile, updateKycStatus, deleteProfile, getProducts,
  getOrders, createAnnouncement,
} from '@/lib/db';
import { formatDate } from '@/lib/formatters';
import { KycImageGallery } from '@/components/admin/KycImageGallery';
import type { Profile, Product, Order, UserRole } from '@/lib/types';

const ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: 'customer', label: 'مشتري' },
  { value: 'merchant', label: 'تاجر' },
  { value: 'super_admin', label: 'مدير عام' },
];

interface Props {
  user: Profile;
  onClose: () => void;
  onUpdated: () => void;
}

export function AdminUserDrawer({ user, onClose, onUpdated }: Props) {
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [role, setRole] = useState<UserRole>(user.role);
  const [roleOpen, setRoleOpen] = useState(false);
  const [notifMsg, setNotifMsg] = useState('');
  const [sendingNotif, setSendingNotif] = useState(false);
  const [acting, setActing] = useState<string | null>(null);

  useEffect(() => {
    setRole(user.role);
    Promise.all([
      getProducts({ storeId: undefined }).catch(() => [] as Product[]),
      getOrders().catch(() => [] as Order[]),
    ]).then(([allProducts, allOrders]) => {
      const userProducts = allProducts.filter((p) => {
        return p.store?.owner_id === user.id;
      });
      const userOrders = allOrders.filter((o) => o.customer_phone === user.phone);
      setProducts(userProducts);
      setOrders(userOrders);
      setLoadingData(false);
    });
  }, [user]);

  const handleRoleChange = async () => {
    setActing('role');
    try {
      await updateProfile(user.id, { role });
      showToast('تم تغيير الدور', 'success');
      setRoleOpen(false);
      onUpdated();
    } catch (error) {
      console.error('role change failed', error);
      showToast('تعذر تغيير الدور', 'error');
    } finally { setActing(null); }
  };

  const handleKyc = async (status: 'approved' | 'rejected') => {
    setActing(`kyc-${status}`);
    try {
      await updateKycStatus(user.id, status);
      showToast(status === 'approved' ? 'تم اعتماد التحقق' : 'تم رفض التحقق', 'success');
      onUpdated();
    } catch (error) {
      console.error('kyc update failed', error);
      showToast('تعذر تحديث التحقق', 'error');
    } finally { setActing(null); }
  };

  const handleSuspend = async () => {
    setActing('suspend');
    try {
      await updateProfile(user.id, { is_suspended: !user.is_suspended });
      showToast(user.is_suspended ? 'تم تفعيل الحساب' : 'تم تجميد الحساب', 'success');
      onUpdated();
    } catch (error) {
      console.error('suspend failed', error);
      showToast('تعذر تحديث الحساب', 'error');
    } finally { setActing(null); }
  };

  const handleBan = async () => {
    if (!window.confirm(`حظر ${user.full_name} نهائياً؟ سيتم حذف الحساب بالكامل.`)) return;
    setActing('ban');
    try {
      await deleteProfile(user.id);
      showToast('تم حظر وحذف الحساب', 'success');
      onClose();
      onUpdated();
    } catch (error) {
      console.error('ban failed', error);
      showToast('تعذر حظر الحساب', 'error');
    } finally { setActing(null); }
  };

  const handleDeleteProducts = async () => {
    if (products.length === 0) { showToast('لا توجد منتجات لهذا التاجر', 'info'); return; }
    if (!window.confirm(`حذف جميع منتجات ${user.full_name} (${products.length} منتج)؟ لا يمكن التراجع.`)) return;
    setActing('delete-products');
    try {
      for (const p of products) {
        await fetch(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/products?id=eq.${p.id}`, {
          method: 'DELETE',
          headers: {
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
        });
      }
      showToast(`تم حذف ${products.length} منتج`, 'success');
      setProducts([]);
      onUpdated();
    } catch (error) {
      console.error('delete products failed', error);
      showToast('تعذر حذف المنتجات', 'error');
    } finally { setActing(null); }
  };

  const handleSendNotif = async () => {
    if (!notifMsg.trim()) { showToast('أدخل نص التنبيه', 'error'); return; }
    setSendingNotif(true);
    try {
      await createAnnouncement({ message: notifMsg.trim(), target_audience: 'all' });
      showToast('تم إرسال التنبيه', 'success');
      setNotifMsg('');
    } catch (error) {
      console.error('notif send failed', error);
      showToast('تعذر إرسال التنبيه', 'error');
    } finally { setSendingNotif(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 animate-fade-in" onClick={onClose}>
      <div className="w-full max-w-lg h-full overflow-y-auto bg-white dark:bg-slate-800 shadow-2xl animate-slide-right" onClick={(e) => e.stopPropagation()} dir="rtl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 text-lg font-bold">
              {user.full_name.charAt(0) || '?'}
            </div>
            <div>
              <h2 className="font-bold text-gray-800 dark:text-white">{user.full_name}</h2>
              <p className="text-xs text-gray-400" dir="ltr">{user.email || user.phone}</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-slate-700"><X className="h-5 w-5 text-gray-500" /></button>
        </div>

        <div className="space-y-5 p-5">
          {/* 1. Dual Activity Stats */}
          <section>
            <h3 className="mb-3 text-sm font-bold text-gray-800 dark:text-white">إحصائيات النشاط</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-teal-50 dark:bg-teal-900/20 p-4">
                <ShoppingBag className="h-5 w-5 text-teal-600 dark:text-teal-400 mb-2" />
                <p className="text-2xl font-bold text-gray-800 dark:text-white">{loadingData ? '—' : orders.length}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">طلبات الشراء</p>
              </div>
              <div className="rounded-xl bg-blue-50 dark:bg-blue-900/20 p-4">
                <Package className="h-5 w-5 text-blue-600 dark:text-blue-400 mb-2" />
                <p className="text-2xl font-bold text-gray-800 dark:text-white">{loadingData ? '—' : products.length}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">المنتجات</p>
              </div>
            </div>
          </section>

          {/* 2. KYC Center */}
          {(user.id_card_front_url || user.selfie_url || user.kyc_status !== 'unsubmitted') && (
            <section>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-white">
                <ShieldCheck className="h-4 w-4" /> مركز التحقق (KYC)
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  user.kyc_status === 'approved' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' :
                  user.kyc_status === 'pending' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' :
                  user.kyc_status === 'rejected' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' :
                  'bg-gray-100 text-gray-500'
                }}`}>{
                  user.kyc_status === 'approved' ? 'موثّق' :
                  user.kyc_status === 'pending' ? 'قيد المراجعة' :
                  user.kyc_status === 'rejected' ? 'مرفوض' : 'لم يقدم'
                }</span>
              </h3>

              {user.national_id_number && (
                <p className="mb-2 text-xs text-gray-500">رقم الهوية: <span dir="ltr">{user.national_id_number}</span></p>
              )}

              <KycImageGallery user={user}>
                {user.kyc_status === 'pending' && (
                  <button
                    onClick={() => handleKyc('approved')}
                    disabled={acting === 'kyc-approved'}
                    className="mt-2 w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-4 text-base font-bold text-white shadow-lg ring-4 ring-emerald-100 transition hover:bg-emerald-700 disabled:opacity-50 dark:ring-emerald-900/40"
                  >
                    {acting === 'kyc-approved' ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-6 w-6" />} التحقق من الحساب
                  </button>
                )}
              </KycImageGallery>

              {user.kyc_status === 'pending' && (
                <button
                  onClick={() => handleKyc('rejected')}
                  disabled={acting === 'kyc-rejected'}
                  className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-50"
                >
                  {acting === 'kyc-rejected' ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />} رفض
                </button>
              )}

              {user.kyc_rejection_reason && (
                <p className="mt-2 text-xs text-red-500">سبب الرفض: {user.kyc_rejection_reason}</p>
              )}
            </section>
          )}

          {/* 3. Account Control */}
          <section>
            <h3 className="mb-3 text-sm font-bold text-gray-800 dark:text-white">تحكم في الحساب</h3>
            <div className="space-y-2">
              <button onClick={handleSuspend} disabled={acting === 'suspend' || user.role === 'super_admin'} className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-100 py-3 text-sm font-bold text-amber-700 transition hover:bg-amber-200 disabled:opacity-40 dark:bg-amber-900/30 dark:text-amber-300">
                {acting === 'suspend' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Snowflake className="h-4 w-4" />}
                {user.is_suspended ? 'فك التجميد' : 'تجميد الحساب'}
              </button>
              <button onClick={handleBan} disabled={acting === 'ban' || user.role === 'super_admin'} className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-3 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-40">
                {acting === 'ban' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ban className="h-4 w-4" />}
                حظر نهائي
              </button>
            </div>
          </section>

          {/* 4. Content Moderation */}
          {user.role === 'merchant' && (
            <section>
              <h3 className="mb-3 text-sm font-bold text-gray-800 dark:text-white">إدارة المحتوى</h3>
              <button onClick={handleDeleteProducts} disabled={acting === 'delete-products'} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-red-500 bg-red-50 py-3 text-sm font-bold text-red-600 transition hover:bg-red-500 hover:text-white disabled:opacity-50 dark:bg-red-900/20 dark:text-red-400">
                {acting === 'delete-products' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                حذف كل منتجات التاجر ({products.length})
              </button>
              <p className="mt-2 flex items-start gap-1 text-xs text-red-400"><AlertTriangle className="h-3 w-3 flex-shrink-0 mt-0.5" /> إجراء خطير: سيتم حذف جميع منتجات التاجر نهائياً</p>
            </section>
          )}

          {/* 5. Direct Notification */}
          <section>
            <h3 className="mb-3 text-sm font-bold text-gray-800 dark:text-white">إرسال تنبيه مباشر</h3>
            <div className="flex gap-2">
              <input value={notifMsg} onChange={(e) => setNotifMsg(e.target.value)} className="modal-input flex-1" placeholder="اكتب رسالة التنبيه..." />
              <button onClick={handleSendNotif} disabled={sendingNotif} className="flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700 disabled:opacity-50">
                {sendingNotif ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bell className="h-4 w-4" />} إرسال
              </button>
            </div>
          </section>

          {/* 6. Role Upgrade */}
          <section>
            <h3 className="mb-3 text-sm font-bold text-gray-800 dark:text-white">تغيير الدور</h3>
            <div className="relative">
              <button onClick={() => setRoleOpen(!roleOpen)} className="flex w-full items-center justify-between rounded-xl border-2 border-gray-200 dark:border-slate-600 bg-gray-50 dark:bg-slate-900 px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                {ROLE_OPTIONS.find((r) => r.value === role)?.label || '—'}
                <ChevronDown className={`h-4 w-4 transition-transform ${roleOpen ? 'rotate-180' : ''}`} />
              </button>
              {roleOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setRoleOpen(false)} />
                  <div className="absolute left-0 right-0 top-full mt-1 z-20 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 shadow-xl overflow-hidden">
                    {ROLE_OPTIONS.map((r) => (
                      <button key={r.value} onClick={() => { setRole(r.value); setRoleOpen(false); }} className={`flex w-full items-center px-4 py-3 text-sm transition-colors ${role === r.value ? 'bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-300 font-semibold' : 'hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300'}`}>
                        {r.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            {role !== user.role && (
              <button onClick={handleRoleChange} disabled={acting === 'role'} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700 disabled:opacity-50">
                {acting === 'role' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />} تأكيد تغيير الدور
              </button>
            )}
          </section>

          {/* Account info */}
          <section className="rounded-xl bg-gray-50 dark:bg-slate-900 p-4 text-xs text-gray-500 space-y-1">
            <div className="flex justify-between"><span>تاريخ الانضمام</span><span>{formatDate(user.created_at)}</span></div>
            <div className="flex justify-between"><span>حالة الحساب</span><span className={user.is_suspended ? 'text-red-500' : 'text-emerald-500'}>{user.is_suspended ? 'مجمّد' : 'نشط'}</span></div>
          </section>
        </div>
      </div>
    </div>
  );
}
