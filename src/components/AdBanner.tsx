import { useEffect, useState } from 'react';
import { getActiveAds } from '@/lib/db';
import type { Ad, AdPlacement } from '@/lib/types';

export function AdBanner({ placement }: { placement: AdPlacement }) {
  const [ads, setAds] = useState<Ad[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    getActiveAds(placement).then(setAds).catch(() => { /* ignore */ });
  }, [placement]);

  useEffect(() => {
    if (ads.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % ads.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [ads.length]);

  if (ads.length === 0) return null;
  const ad = ads[currentIndex];

  return (
    <a href={ad.target_url} className="block overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm transition-shadow hover:shadow-md" dir="rtl">
      <div className="relative aspect-[16/7] w-full overflow-hidden bg-gray-100 dark:bg-gray-800">
        <img src={ad.image_url} alt={ad.title} className="h-full w-full object-cover" />
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-3">
          <p className="text-sm font-bold text-white line-clamp-1">{ad.title}</p>
        </div>
      </div>
    </a>
  );
}
