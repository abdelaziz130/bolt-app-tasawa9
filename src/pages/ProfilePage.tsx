import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, RotateCw, Store, ShieldCheck, Clock, CheckCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ProfileInfoCard, MerchantProductsSection } from '@/components/profile/ProfileSections';

export function ProfilePage() {
  const { profile, profileError, refreshProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => { refreshProfile(); }, [refreshProfile]);

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
    navigate('/', { replace: true });
  };

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        {profileError ? (
          <>
            <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">{profileError}</p>
            <button onClick={() => refreshProfile()} className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-700">
              <RotateCw className="h-4 w-4" /> إعادة المحاولة
            </button>
          </>
        ) : (
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
        )}
      </div>
    );
  }

  const isCustomer = profile.role === 'customer';
  const kycStatus = profile.kyc_status;

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-6 md:py-10">
      <ProfileInfoCard profile={profile} />

      {/* Start Selling upgrade section — only for customers */}
      {isCustomer && (
        <section className="overflow-hidden rounded-2xl border border-teal-200 dark:border-teal-800 bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-slate-800 p-6" dir="rtl">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white shadow-lg">
              <Store className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">ابدأ البيع على المنصة</h2>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">ترقية حسابك إلى تاجر يتيح لك إنشاء متجر ونشر منتجاتك. يتطلب التحقق من الهوية (KYC).</p>
              <button
                onClick={() => navigate('/kyc')}
                className="mt-4 flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-700 shadow-lg"
              >
                <ShieldCheck className="h-4 w-4" /> ابدأ البيع
              </button>
            </div>
          </div>
        </section>
      )}

      {/* KYC status for customers who submitted / are pending */}
      {isCustomer && kycStatus === 'pending' && (
        <div className="flex items-center gap-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4" dir="rtl">
          <Clock className="h-5 w-5 flex-shrink-0 text-amber-500" />
          <p className="text-sm text-amber-700 dark:text-amber-300">طلب التحقق من هويتك قيد المراجعة. سيتم إشعارك فور الموافقة ويمكنك بعدها فتح متجرك.</p>
        </div>
      )}

      {isCustomer && kycStatus === 'rejected' && (
        <div className="flex items-center gap-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-4" dir="rtl">
          <ShieldCheck className="h-5 w-5 flex-shrink-0 text-red-500" />
          <div>
            <p className="text-sm text-red-700 dark:text-red-300">تم رفض طلب التحقق السابق.</p>
            <button onClick={() => navigate('/kyc')} className="mt-1 text-xs font-bold text-red-600 dark:text-red-400 underline">إعادة تقديم الطلب</button>
          </div>
        </div>
      )}

      {profile.role === 'merchant' && kycStatus === 'approved' && (
        <div className="flex items-center gap-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 p-4" dir="rtl">
          <CheckCircle className="h-5 w-5 flex-shrink-0 text-emerald-500" />
          <p className="text-sm text-emerald-700 dark:text-emerald-300">تم التحقق من هويتك. يمكنك إدارة متجرك من لوحة التاجر.</p>
        </div>
      )}

      {profile.role === 'merchant' && <MerchantProductsSection ownerId={profile.id} />}

      <div className="border-t border-gray-200 pt-6 dark:border-slate-700">
        <button
          onClick={handleSignOut}
          disabled={signingOut}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-red-500 bg-red-50 py-3.5 text-sm font-bold text-red-600 transition-colors hover:bg-red-600 hover:text-white disabled:opacity-50 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-600 dark:hover:text-white"
        >
          <LogOut className="h-5 w-5" /> {signingOut ? 'جاري تسجيل الخروج...' : 'تسجيل الخروج'}
        </button>
      </div>
    </div>
  );
}
