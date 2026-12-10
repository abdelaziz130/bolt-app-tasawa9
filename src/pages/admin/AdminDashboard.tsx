import { useEffect, useState } from 'react';
import { Users, Store, Package, ShoppingCart, TrendingUp, Clock, CheckCircle, Trophy, MapPin, DollarSign, Percent, ShieldCheck, Loader2, Lock, Unlock, EyeOff } from 'lucide-react';
import { getAllStores, getProducts, getOrders, getProfiles, getPlatformSettings, updatePlatformSettings } from '@/lib/db';
import { formatPrice } from '@/lib/formatters';
import type { Store as StoreType, Product, Order, Profile, PlatformSettings, KycMode } from '@/lib/types';

const KYC_MODE_OPTIONS: Array<{ value: KycMode; label: string; desc: string; icon: typeof Lock; color: string }> = [
  { value: 'disabled', label: 'إيقاف', desc: 'إيقاف التوثيق بالكامل — النشر فوري للجميع', icon: EyeOff, color: 'gray' },
  { value: 'optional', label: 'اختياري', desc: 'النشر بدون توثيق، وقبول الطلبات الطوعية', icon: Unlock, color: 'blue' },
  { value: 'mandatory', label: 'إجباري', desc: 'حظر النشر حتى موافقة الإدارة على التوثيق', icon: Lock, color: 'amber' },
];

export function AdminDashboard() {
  const [stores, setStores] = useState<StoreType[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [kycMode, setKycMode] = useState<KycMode>('mandatory');
  const [savingKycMode, setSavingKycMode] = useState(false);

  useEffect(() => {
    Promise.all([getAllStores(), getProducts(), getOrders(), getProfiles(), getPlatformSettings()]).then(([s, p, o, pr, st]) => {
      setStores(s); setProducts(p); setOrders(o); setProfiles(pr); setSettings(st);
      if (st) setKycMode(st.kyc_mode ?? 'mandatory');
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleKycModeChange = async (mode: KycMode) => {
    if (!settings || mode === kycMode) return;
    setSavingKycMode(true);
    try {
      await updatePlatformSettings(settings.id, { kyc_mode: mode });
      setKycMode(mode);
    } finally {
      setSavingKycMode(false);
    }
  };

  if (loading) return <div className="p-12 text-center"><div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" /></div>;

  const pendingKyc = profiles.filter((p) => p.kyc_status === 'pending').length;
  const approvedMerchants = profiles.filter((p) => p.role === 'merchant').length;
  const completedOrders = orders.filter((o) => o.status === 'approved' || o.status === 'delivered');
  const gmv = completedOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
  const commissionRate = settings?.commission_percentage ?? 5;
  const netOrderAmounts = completedOrders.reduce((sum, o) => sum + (Number(o.total_amount) - Number(o.delivery_fee)), 0);
  const platformRevenue = netOrderAmounts * (commissionRate / 100);
  const merchantEarnings = gmv - platformRevenue;
  const openDisputes = orders.filter((o) => o.is_disputed && (o.dispute_status === 'open' || o.dispute_status === 'frozen')).length;

  const stats = [
    { label: 'المتاجر', value: stores.length, icon: Store, color: 'teal' },
    { label: 'المستخدمون', value: profiles.length, icon: Users, color: 'blue' },
    { label: 'المنتجات', value: products.length, icon: Package, color: 'amber' },
    { label: 'الطلبات', value: orders.length, icon: ShoppingCart, color: 'purple' },
    { label: 'تجار معتمدون', value: approvedMerchants, icon: CheckCircle, color: 'emerald' },
    { label: 'تحقق معلق', value: pendingKyc, icon: Clock, color: 'red' },
    { label: 'نزاعات مفتوحة', value: openDisputes, icon: Clock, color: 'orange' },
  ];

  // Top merchants by completed order revenue
  const merchantRevenueMap = new Map<string, { storeName: string; ownerName: string; revenue: number; orderCount: number }>();
  completedOrders.forEach((o) => {
    const store = stores.find((s) => s.id === o.store_id);
    if (!store) return;
    const existing = merchantRevenueMap.get(store.id) ?? { storeName: store.name, ownerName: store.owner?.full_name ?? '—', revenue: 0, orderCount: 0 };
    existing.revenue += Number(o.total_amount);
    existing.orderCount += 1;
    merchantRevenueMap.set(store.id, existing);
  });
  const topMerchants = Array.from(merchantRevenueMap.entries()).sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 5);

  // Wilaya distribution
  const wilayaMap = new Map<string, number>();
  orders.forEach((o) => { wilayaMap.set(o.wilaya, (wilayaMap.get(o.wilaya) ?? 0) + 1); });
  const topWilayas = Array.from(wilayaMap.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const maxWilayaCount = topWilayas[0]?.[1] ?? 1;

  return (
    <div dir="rtl">
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">لوحة التحكم الرئيسية</h1>

      {/* خيارات الموقع — Platform Settings */}
      <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <h2 className="flex items-center gap-2 font-bold text-gray-800 dark:text-white mb-1">
          <ShieldCheck className="h-5 w-5 text-blue-500" /> خيارات الموقع
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">نظام توثيق الهوية (KYC) — تحكم في سياسة نشر المنتجات. يتم التطبيق فوراً على كل المنصة.</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {KYC_MODE_OPTIONS.map((opt) => {
            const active = kycMode === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => handleKycModeChange(opt.value)}
                disabled={savingKycMode || !settings}
                className={`flex flex-col items-start gap-1 rounded-xl border-2 p-4 text-right transition-all disabled:opacity-50 ${
                  active
                    ? 'border-teal-600 bg-teal-50 dark:bg-teal-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                }`}
              >
                <div className="flex w-full items-center gap-2">
                  <opt.icon className={`h-5 w-5 ${active ? 'text-teal-600 dark:text-teal-400' : 'text-gray-400'}`} />
                  <span className={`text-sm font-bold ${active ? 'text-teal-700 dark:text-teal-300' : 'text-gray-700 dark:text-gray-300'}`}>{opt.label}</span>
                  {savingKycMode && <Loader2 className="mr-auto h-4 w-4 animate-spin text-gray-400" />}
                  {active && !savingKycMode && <CheckCircle className="mr-auto h-4 w-4 text-teal-600" />}
                </div>
                <p className="text-xs text-gray-400 mt-1">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Basic stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 bg-${s.color}-100 dark:bg-${s.color}-900/30`}>
              <s.icon className={`w-5 h-5 text-${s.color}-600 dark:text-${s.color}-400`} />
            </div>
            <p className="text-2xl font-bold text-gray-800 dark:text-white">{s.value}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{s.label}</p>
          </div>
        ))}
      </div>

      {/* GMV & Commission split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        <div className="rounded-2xl bg-gradient-to-br from-teal-600 to-cyan-700 p-6 text-white">
          <div className="flex items-center gap-2 mb-3"><TrendingUp className="h-6 w-6" /><span className="text-sm font-medium text-white/80">إجمالي حجم المبيعات (GMV)</span></div>
          <p className="text-3xl font-bold">{formatPrice(gmv)}</p>
          <p className="mt-2 text-xs text-white/70">من {completedOrders.length} طلب مكتمل</p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center gap-2 mb-3"><DollarSign className="h-6 w-6 text-emerald-600" /><span className="text-sm font-medium text-gray-500">أرباح التجار</span></div>
          <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{formatPrice(merchantEarnings)}</p>
          <p className="mt-2 text-xs text-gray-400">بعد خصصم عمولة المنصة</p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center gap-2 mb-3"><Percent className="h-6 w-6 text-blue-600" /><span className="text-sm font-medium text-gray-500">أرباح المنصة الصافية</span></div>
          <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">{formatPrice(platformRevenue)}</p>
          <p className="mt-2 text-xs text-gray-400">عمولة {commissionRate}% على {formatPrice(netOrderAmounts)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top merchants leaderboard */}
        <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700"><h2 className="flex items-center gap-2 font-bold text-gray-800 dark:text-white"><Trophy className="h-5 w-5 text-amber-500" /> أفضل التجار</h2></div>
          {topMerchants.length === 0 ? (
            <div className="p-8 text-center text-gray-400">لا توجد بيانات بعد</div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              {topMerchants.map(([storeId, data], i) => (
                <div key={storeId} className="p-4 flex items-center gap-3">
                  <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold ${i === 0 ? 'bg-amber-100 text-amber-700' : i === 1 ? 'bg-gray-200 text-gray-600' : i === 2 ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-400'}`}>{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium text-gray-800 dark:text-white">{data.storeName}</p>
                    <p className="text-xs text-gray-400">{data.ownerName} · {data.orderCount} طلب</p>
                  </div>
                  <span className="text-sm font-bold text-teal-600 dark:text-teal-400">{formatPrice(data.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Wilaya distribution */}
        <div className="rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700"><h2 className="flex items-center gap-2 font-bold text-gray-800 dark:text-white"><MapPin className="h-5 w-5 text-teal-500" /> توزيع الطلبات حسب الولاية</h2></div>
          {topWilayas.length === 0 ? (
            <div className="p-8 text-center text-gray-400">لا توجد طلبات بعد</div>
          ) : (
            <div className="p-4 space-y-3">
              {topWilayas.map(([wilaya, count]) => (
                <div key={wilaya}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-gray-700 dark:text-gray-300">{wilaya}</span>
                    <span className="text-gray-400">{count} طلب</span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
                    <div className="h-full rounded-full bg-teal-500" style={{ width: `${(count / maxWilayaCount) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent orders */}
      <div className="mt-4 rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700"><h2 className="font-bold text-gray-800 dark:text-white">أحدث الطلبات</h2></div>
        <div className="divide-y divide-gray-100 dark:divide-gray-700">
          {orders.slice(0, 5).map((o) => (
            <div key={o.id} className="p-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-800 dark:text-white">{o.customer_name}</p>
                <p className="text-xs text-gray-400">{o.wilaya} · {o.dispute_status !== 'none' && o.is_disputed ? '⚠ نزاع' : o.status}</p>
              </div>
              <div className="text-left">
                <p className="text-sm font-bold text-teal-600 dark:text-teal-400">{formatPrice(Number(o.total_amount))}</p>
              </div>
            </div>
          ))}
          {orders.length === 0 && <div className="p-8 text-center text-gray-400">لا توجد طلبات</div>}
        </div>
      </div>
    </div>
  );
}
