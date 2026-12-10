import { useState, useEffect } from 'react';
import { X, IdCard, Camera, ZoomIn, XCircle } from 'lucide-react';
import type { Profile } from '@/lib/types';

interface Doc {
  label: string;
  url: string | null;
  icon: typeof IdCard;
}

interface KycImageGalleryProps {
  user: Profile;
  children?: React.ReactNode;
}

export function KycImageGallery({ user, children }: KycImageGalleryProps) {
  const [enlarged, setEnlarged] = useState<Doc | null>(null);

  const docs: Doc[] = [
    { label: 'بطاقة التعريف (الوجه)', url: user.id_card_front_url, icon: IdCard },
    { label: 'بطاقة التعريف (الظهر)', url: user.id_card_back_url, icon: IdCard },
    { label: 'صورة شخصية (سيلفي)', url: user.selfie_url, icon: Camera },
  ];

  useEffect(() => {
    if (!enlarged) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setEnlarged(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enlarged]);

  return (
    <div className="space-y-3">
      <div className="space-y-3">
        {docs.map((doc) => (
          <div key={doc.label}>
            <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-1.5"><doc.icon className="w-4 h-4" /> {doc.label}</h3>
            {doc.url ? (
              <button
                type="button"
                onClick={() => setEnlarged(doc)}
                className="group relative block w-full overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
                title="اضغط للتكبير"
              >
                <img src={doc.url} alt={doc.label} className="w-full max-h-64 object-contain bg-gray-50 dark:bg-slate-900 transition-transform group-hover:scale-[1.02]" />
                <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-lg bg-black/60 px-2 py-1 text-[10px] font-medium text-white opacity-80 transition-opacity group-hover:opacity-100">
                  <ZoomIn className="h-3 w-3" /> تكبير
                </span>
              </button>
            ) : (
              <p className="flex items-center gap-1.5 text-sm text-gray-400"><XCircle className="w-4 h-4" /> لم يتم الرفع</p>
            )}
          </div>
        ))}
      </div>

      {children}

      {enlarged && (
        <div
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/90 p-4 animate-fade-in"
          onClick={() => setEnlarged(null)}
        >
          <div className="flex w-full items-center justify-between px-2 pb-3 text-white">
            <p className="flex items-center gap-2 text-sm font-bold"><enlarged.icon className="h-4 w-4" /> {enlarged.label}</p>
            <button onClick={() => setEnlarged(null)} className="rounded-lg p-2 hover:bg-white/10" aria-label="إغلاق">
              <X className="h-6 w-6" />
            </button>
          </div>
          <img
            src={enlarged.url ?? ''}
            alt={enlarged.label}
            className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
