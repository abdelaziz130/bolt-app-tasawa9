import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Store, LayoutDashboard, Mail, Phone, IdCard, CalendarDays, ShieldCheck, User } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { getProducts, getStoreByOwner } from '@/lib/db';
import { getFriendlyErrorMessage } from '@/lib/supabase';
import { formatDate } from '@/lib/formatters';
import type { Product, Profile } from '@/lib/types';

const ROLE_LABELS: Record<Profile['role'], string> = {
  customer: 'عميل',
  merchant: 'تاجر',
  super_admin: 'مدير المنصة',
};

const KYC_LABELS: Record<Profile['kyc_status'], { label: string; className: string }> = {
  unsubmitted: { label: 'لم يتم تقديم التحقق', className: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300' },
  pending: { label: 'قيد المراجعة', className: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200' },
  approved: { label: 'موثّق', className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200' },
  rejected: { label: 'مرفوض', className: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200' },
};

export function ProfileInfoCard({ profile }: { profile: Profile }) {
  const kyc = KYC_LABELS[profile.kyc_status];
  const initial = profile.full_name.trim().charAt(0) || '?';

  const rows = [
    { icon: User, label: 'الاسم الكامل', value: profile.full_name, ltr: false },
    { icon: Mail, label: 'البريد الإلكتروني', value: profile.email, ltr: true },
    { icon: Phone, label: 'رقم الهاتف', value: profile.phone, ltr: true },
    { icon: ShieldCheck, label: 'نوع الحساب', value: ROLE_LABELS[profile.role], ltr: false },
    { icon: ShieldCheck, label: 'حالة الحساب', value: profile.is_suspended ? 'موقوف' : 'نشط', ltr: false },
    { icon: IdCard, label: 'رقم بطاقة التعريف', value: profile.national_id_number, ltr: true },
    { icon: CalendarDays, label: 'تاريخ الميلاد', value: profile.date_of_birth ? formatDate(profile.date_of_birth) : null, ltr: false },
    { icon: CalendarDays, label: 'تاريخ الانضمام', value: formatDate(profile.created_at), ltr: false },
  ];

  return (
    <section className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="bg-gradient-to-l from-teal-600 to-cyan-700 p-6 text-white">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl bg-white/20 text-2xl font-bold">{initial}</div>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold">{profile.full_name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-white/20 px-2.5 py-1 font-semibold">{ROLE_LABELS[profile.role]}</span>
              {profile.role === 'merchant' && (
                <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${kyc.className}`}>
                  <ShieldCheck className="h-3 w-3" /> {kyc.label}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <ul className="divide-y divide-gray-100 dark:divide-gray-700">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center gap-3 px-6 py-4">
            <row.icon className="h-4 w-4 flex-shrink-0 text-gray-400" />
            <span className="text-sm text-gray-500 dark:text-gray-400">{row.label}</span>
            <span className="mr-auto truncate text-sm font-semibold text-gray-800 dark:text-gray-100" dir={row.ltr ? 'ltr' : undefined}>
              {row.value || '—'}
            </span>
          </li>
        ))}
      </ul>

      {profile.role === 'merchant' && (
        <div className="border-t border-gray-100 p-6 dark:border-gray-700">
          <Link to="/merchant" className="flex w-fit items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-teal-700">
            <LayoutDashboard className="h-4 w-4" /> لوحة التاجر
          </Link>
        </div>
      )}
    </section>
  );
}

export function MerchantProductsSection({ ownerId }: { ownerId: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [hasStore, setHasStore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const store = await getStoreByOwner(ownerId);
        const items = store ? await getProducts({ storeId: store.id }) : [];
        if (cancelled) return;
        setHasStore(!!store);
        setProducts(items);
      } catch (cause) {
        console.error('merchant products load failed', cause);
        if (!cancelled) setError(getFriendlyErrorMessage(cause));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [ownerId]);

  return (
    <section className="space-y-4">
      <h2 className="flex items-center gap-2 text-lg font-bold text-gray-800 dark:text-white">
        <Package className="h-5 w-5" /> منتجاتي المنشورة ({products.length})
      </h2>

      {loading && <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" /></div>}

      {!loading && error && <p className="rounded-2xl bg-red-50 p-6 text-center text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">{error}</p>}

      {!loading && !error && !hasStore && (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-gray-700 dark:bg-gray-800">
          <Store className="mx-auto mb-3 h-12 w-12 text-gray-300" />
          <p className="mb-4 text-gray-500 dark:text-gray-400">لم تقم بإنشاء متجر بعد</p>
          <Link to="/merchant/store" className="font-bold text-teal-600 dark:text-teal-400">إنشاء متجر</Link>
        </div>
      )}

      {!loading && !error && hasStore && products.length === 0 && (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center dark:border-gray-700 dark:bg-gray-800">
          <Package className="mx-auto mb-3 h-12 w-12 text-gray-300" />
          <p className="mb-4 text-gray-500 dark:text-gray-400">لم تنشر أي منتج بعد</p>
          <Link to="/merchant/products" className="font-bold text-teal-600 dark:text-teal-400">إضافة منتج</Link>
        </div>
      )}

      {!loading && !error && products.length > 0 && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </section>
  );
}
