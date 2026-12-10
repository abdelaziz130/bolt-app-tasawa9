import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Clapperboard, RotateCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getReels } from '@/lib/db';
import { getFriendlyErrorMessage } from '@/lib/supabase';
import { ReelItem } from '@/components/ReelItem';
import { ReelUploadModal } from '@/components/ReelUploadModal';
import { AdBanner } from '@/components/AdBanner';
import type { Reel } from '@/lib/types';

export function ReelsPage() {
  const { isAuthed } = useAuth();
  const navigate = useNavigate();
  const feedRef = useRef<HTMLDivElement>(null);
  const [reels, setReels] = useState<Reel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);

  const loadReels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setReels(await getReels());
      setActiveIndex(0);
    } catch (cause) {
      console.error('reels load failed', cause);
      setError(getFriendlyErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadReels(); }, [loadReels]);

  const handleScroll = () => {
    const el = feedRef.current;
    if (!el || el.clientHeight === 0) return;
    setActiveIndex(Math.round(el.scrollTop / el.clientHeight));
  };

  const openUpload = () => {
    if (!isAuthed) {
      navigate('/login');
      return;
    }
    setUploadOpen(true);
  };

  const handleUploaded = () => {
    setUploadOpen(false);
    loadReels();
  };

  return (
    <div className="fixed inset-x-0 top-0 bottom-16 z-0 mx-auto max-w-md bg-black">
      <div ref={feedRef} onScroll={handleScroll} className="h-full w-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain scrollbar-none">
        {!loading && !error && (
          <div className="px-3 pt-3">
            <AdBanner placement="reels" />
          </div>
        )}
        {loading && (
          <div className="flex h-full items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-white/30 border-t-white" />
          </div>
        )}

        {!loading && error && (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center text-white">
            <p className="text-sm text-white/80">{error}</p>
            <button onClick={loadReels} className="flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold hover:bg-white/25">
              <RotateCw className="h-4 w-4" /> إعادة المحاولة
            </button>
          </div>
        )}

        {!loading && !error && reels.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center text-white">
            <Clapperboard className="h-14 w-14 text-white/40" />
            <p className="font-bold">لا توجد فيديوهات بعد</p>
            <p className="text-sm text-white/70">كن أول من ينشر فيديو لمنتجاته</p>
          </div>
        )}

        {!loading && !error && reels.map((reel, index) => (
          <ReelItem
            key={reel.id}
            reel={reel}
            active={index === activeIndex}
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
          />
        ))}
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-4">
        <span className="rounded-lg bg-black/30 px-3 py-1.5 text-sm font-bold text-white backdrop-blur-sm">ريلز</span>
      </div>

      <button
        onClick={openUpload}
        aria-label="نشر فيديو"
        className="absolute bottom-4 right-4 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-teal-500 text-white shadow-xl transition-transform hover:scale-105 active:scale-95"
      >
        <Plus className="h-6 w-6" />
      </button>

      <ReelUploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} onUploaded={handleUploaded} />
    </div>
  );
}
