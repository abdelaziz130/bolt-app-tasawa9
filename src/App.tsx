import { HashRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useCallback, useEffect, useState } from 'react';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { CartProvider } from '@/contexts/CartContext';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { Header } from '@/components/Header';
import { Ticker } from '@/components/Ticker';
import { BottomNav } from '@/components/BottomNav';
import { PWAInstallButton } from '@/components/PWAInstallButton';
import { AnnouncementBanner } from '@/components/AnnouncementBanner';
import { SplashScreen, shouldShowSplash } from '@/components/SplashScreen';
import { HomePage } from '@/pages/HomePage';
import { ProductDetailPage } from '@/pages/ProductDetailPage';
import { CartPage } from '@/pages/CartPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { OrderConfirmationPage } from '@/pages/OrderConfirmationPage';
import { TrackOrderPage } from '@/pages/TrackOrderPage';
import { StorePage } from '@/pages/StorePage';
import { LoginPage } from '@/pages/LoginPage';
import { SignupPage } from '@/pages/SignupPage';
import { KycPage } from '@/pages/KycPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { ReelsPage } from '@/pages/ReelsPage';
import { MerchantLayout } from '@/pages/merchant/MerchantLayout';
import { MerchantDashboard } from '@/pages/merchant/MerchantDashboard';
import { MerchantStorePage } from '@/pages/merchant/MerchantStorePage';
import { MerchantProductsPage } from '@/pages/merchant/MerchantProductsPage';
import { MerchantOrdersPage } from '@/pages/merchant/MerchantOrdersPage';
import { AdminLayout } from '@/pages/admin/AdminLayout';
import { AdminLoginPage } from '@/pages/admin/AdminLoginPage';
import { AdminDashboard } from '@/pages/admin/AdminDashboard';
import { AdminKycPage } from '@/pages/admin/AdminKycPage';
import { AdminStoresPage } from '@/pages/admin/AdminStoresPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { AdminOrdersPage } from '@/pages/admin/AdminOrdersPage';
import { AdminProductsPage } from '@/pages/admin/AdminProductsPage';
import { AdminDisputesPage } from '@/pages/admin/AdminDisputesPage';
import { AdminAnnouncementsPage } from '@/pages/admin/AdminAnnouncementsPage';
import { AdminAdsPage } from '@/pages/admin/AdminAdsPage';
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage';
import { AdminProfilePage } from '@/pages/admin/AdminProfilePage';

function StorefrontLayout() {
  return <div className="min-h-screen min-h-[100dvh] flex flex-col bg-gray-50 dark:bg-gray-950 has-bottom-nav"><Ticker /><AnnouncementBanner /><Header /><main className="flex-1"><Outlet /></main><BottomNav /><PWAInstallButton /></div>;
}

function ImmersiveLayout() {
  return <div className="min-h-screen min-h-[100dvh] bg-black"><Outlet /><BottomNav /></div>;
}

function ProtectedRoute({ children, requireRole }: { children: React.ReactNode; requireRole?: 'merchant' | 'super_admin' }) {
  const { isAuthed, profile, loading } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingScreen />;
  if (!isAuthed) return <Navigate to="/login" state={{ from: location }} replace />;
  if (requireRole && profile?.role !== requireRole) {
    if (profile?.role === 'super_admin') return <Navigate to="/admin" replace />;
    if (profile?.role === 'merchant') return <Navigate to="/merchant" replace />;
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function AdminGuard({ children }: { children: React.ReactNode }) {
  const { isAuthed, profile, loading } = useAuth();
  if (loading || (isAuthed && !profile)) return <LoadingScreen dark />;
  if (!isAuthed) return <AdminLoginPage />;
  if (profile?.role !== 'super_admin') {
    if (profile?.role === 'merchant') return <Navigate to="/merchant" replace />;
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function LoadingScreen({ dark = false }: { dark?: boolean }) {
  return <div className={`min-h-screen flex items-center justify-center ${dark ? 'bg-slate-950' : ''}`}><div className="h-10 w-10 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" /></div>;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  return <AdminGuard><AdminLayout>{children}</AdminLayout></AdminGuard>;
}

function AppRoutes() {
  return <><ScrollToTop /><Routes>
    <Route element={<StorefrontLayout />}>
      <Route path="/" element={<HomePage />} /><Route path="/products" element={<HomePage />} /><Route path="/product/:id" element={<ProductDetailPage />} /><Route path="/store/:slug" element={<StorePage />} /><Route path="/cart" element={<CartPage />} /><Route path="/checkout" element={<CheckoutPage />} /><Route path="/order/:id" element={<OrderConfirmationPage />} /><Route path="/track" element={<TrackOrderPage />} /><Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
    </Route>
    <Route element={<ImmersiveLayout />}><Route path="/reels" element={<ReelsPage />} /></Route>
    <Route path="/login" element={<LoginPage />} /><Route path="/signup" element={<SignupPage />} /><Route path="/kyc" element={<ProtectedRoute><KycPage /></ProtectedRoute>} />
    <Route path="/merchant" element={<ProtectedRoute requireRole="merchant"><MerchantLayout><MerchantDashboard /></MerchantLayout></ProtectedRoute>} /><Route path="/merchant/store" element={<ProtectedRoute requireRole="merchant"><MerchantLayout><MerchantStorePage /></MerchantLayout></ProtectedRoute>} /><Route path="/merchant/products" element={<ProtectedRoute requireRole="merchant"><MerchantLayout><MerchantProductsPage /></MerchantLayout></ProtectedRoute>} /><Route path="/merchant/orders" element={<ProtectedRoute requireRole="merchant"><MerchantLayout><MerchantOrdersPage /></MerchantLayout></ProtectedRoute>} />
    <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} /><Route path="/admin/kyc" element={<AdminRoute><AdminKycPage /></AdminRoute>} /><Route path="/admin/stores" element={<AdminRoute><AdminStoresPage /></AdminRoute>} /><Route path="/admin/users" element={<AdminRoute><AdminUsersPage /></AdminRoute>} /><Route path="/admin/orders" element={<AdminRoute><AdminOrdersPage /></AdminRoute>} /><Route path="/admin/products" element={<AdminRoute><AdminProductsPage /></AdminRoute>} /><Route path="/admin/disputes" element={<AdminRoute><AdminDisputesPage /></AdminRoute>} /><Route path="/admin/announcements" element={<AdminRoute><AdminAnnouncementsPage /></AdminRoute>} /><Route path="/admin/ads" element={<AdminRoute><AdminAdsPage /></AdminRoute>} /><Route path="/admin/settings" element={<AdminRoute><AdminSettingsPage /></AdminRoute>} /><Route path="/admin/profile" element={<AdminRoute><AdminProfilePage /></AdminRoute>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></>;
}

export default function App() {
  const [splashOpen, setSplashOpen] = useState(shouldShowSplash);
  const handleSplashDone = useCallback(() => setSplashOpen(false), []);
  return <ThemeProvider><ToastProvider><AuthProvider><CartProvider><HashRouter>{splashOpen && <SplashScreen onDone={handleSplashDone} />}<AppRoutes /></HashRouter></CartProvider></AuthProvider></ToastProvider></ThemeProvider>;
}
