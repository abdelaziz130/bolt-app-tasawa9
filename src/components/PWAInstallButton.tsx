import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePwaInstall } from '@/hooks/usePwaInstall';

const DISMISSED_KEY = 'tasawa9-pwa-dismissed';

export function PWAInstallButton() {
  const { canInstall, installed, install } = usePwaInstall();
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISSED_KEY) === '1');

  if (!canInstall || installed || dismissed) return null;

  const handleDismiss = () => {
    localStorage.setItem(DISMISSED_KEY, '1');
    setDismissed(true);
  };

  return (
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 animate-slide-up md:bottom-4">
      <div className="flex items-center gap-3 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 px-4 py-3 max-w-sm">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center flex-shrink-0">
          <Download className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-gray-800 dark:text-white">تثبيت التطبيق</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">ثبّت تسوق على هاتفك للوصول السريع</p>
        </div>
        <button
          onClick={() => install()}
          className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg px-3 py-2 transition-colors flex-shrink-0"
        >
          تثبيت
        </button>
        <button
          onClick={handleDismiss}
          className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 flex-shrink-0"
          aria-label="إغلاق"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
