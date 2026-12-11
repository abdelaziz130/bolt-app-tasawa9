import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Clapperboard, RotateCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { getReels, getReelLikeCounts, getReelCommentCounts, getMyLikedReelIds, likeReel, unlikeReel, getStoreVerified } from '@/lib/db';
import { getFriendlyErrorMessage } from '@/lib/supabase';
import { ReelItem } from '@/components/ReelItem';
import { ReelUploadModal } from '@/components/ReelUploadModal';
import { CommentsDrawer } from '@/components/reels/CommentsDrawer';
import { QuickCheckoutSheet } from '@/components/reels/QuickCheckoutSheet';
import type { Reel } from '@/lib/types';

interface FeedMeta {
  likes: Record<string, number>;
  liked: Set<string>;
  comments: Record<string, number>;
}

export function ReelsPage() {
  const { isAuthed, profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const feedRef = useRef<HTMLDivElement>(null);
  const [reels, setReels] = useState<Reel[]>([]);
  const [meta, setMeta] = useState<FeedMeta>({ likes: {}, liked: new Set(), comments: {} });
  const [verifiedMap, setVerifiedMap] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [commentsReelId, setCommentsReelId] = useState<string | null>(null);
  const [checkoutProduct, setCheckoutProduct] = useState<Reel['product']>(null);

  const loadReels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getReels();
      setReels(data);
      setActiveIndex(0);
      const ids = data.map((r) => r.id);
      const [likes, comments, likedIds] = await Promise.all([
        getReelLikeCounts(ids).catch(() => ({} as Record<string, number>)),
        getReelCommentCounts(ids).catch(() => ({} as Record<string, number>)),
        profile ? getMyLikedReelIds(ids, profile.id).catch(() => [] as string[]) : Promise.resolve([] as string[]),
      ]);
      setMeta({ likes, comments, liked: new Set(likedIds) });

      const storeIds = Array.from(new Set(data.map((r) => r.product?.store_id).filter((id): id is string => !!id)));
      const verifications = await Promise.all(storeIds.map(async (id) => [id, await getStoreVerified(id).catch(() => false)] as const));
      setVerifiedMap(Object.fromEntries(verifications));
    } catch (cause) {
      console.error('reels load failed', cause);
      setError(getFriendlyErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [profile]);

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
    showToast('تم نشر الفيديو بنجاح', 'success');
  };

  const handleToggleLike = async (reelId: string) => {
    if (!isAuthed) { showToast('سجّل الدخول للإعجاب', 'info'); return; }
    const liked = meta.liked.has(reelId);
    setMeta((prev) => {
      const nextLiked = new Set(prev.liked);
      if (liked) nextLiked.delete(reelId); else nextLiked.add(reelId);
      return {
        ...prev,
        liked: nextLiked,
        likes: { ...prev.likes, [reelId]: Math.max(0, (prev.likes[reelId] ?? 0) + (liked ? -1 : 1)) },
      };
    });
    try {
      if (liked) await unlikeReel(reelId); else await likeReel(reelId);
    } catch (cause) {
      console.error('like toggle failed', cause);
      setMeta((prev) => {
        const nextLiked = new Set(prev.liked);
        if (liked) nextLiked.add(reelId); else nextLiked.delete(reelId);
        return {
          ...prev,
          liked: nextLiked,
          likes: { ...prev.likes, [reelId]: Math.max(0, (prev.likes[reelId] ?? 0) + (liked ? 1 : -1)) },
        };
      });
    }
  };

  const handleShare = async (reel: Reel) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/reels`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'فيديو من تسوق', text: reel.caption || undefined, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      showToast('تم نسخ رابط الفيديو', 'success');
    } catch {
      /* user cancelled share sheet */
    }
  };

  const activeReel = reels[activeIndex] ?? null;
  const activeProduct = activeReel?.product ?? null;

  return (
    <div className="fixed inset-x-0 top-0 bottom-16 z-0 mx-auto max-w-md bg-black md:max-w-none md:bottom-0">
      <div ref={feedRef} onScroll={handleScroll} className="h-full w-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain no-scrollbar md:max-w-[420px] md:mx-auto">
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

        {!loading && !error && reels.map((reel, index) => {
          const storeId = reel.product?.store_id ?? null;
          return (
            <ReelItem
              key={reel.id}
              reel={reel}
              active={index === activeIndex}
              muted={muted}
              onToggleMute={() => setMuted((m) => !m)}
              likeCount={meta.likes[reel.id] ?? 0}
              likedByMe={meta.liked.has(reel.id)}
              commentCount={meta.comments[reel.id] ?? 0}
              onToggleLike={() => handleToggleLike(reel.id)}
              onOpenComments={() => setCommentsReelId(reel.id)}
              onShare={() => handleShare(reel)}
              onBuyNow={() => setCheckoutProduct(reel.product ?? null)}
              storeVerified={storeId ? (verifiedMap[storeId] ?? false) : false}
            />
          );
        })}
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

      {commentsReelId && (
        <CommentsDrawer
          reelId={commentsReelId}
          onClose={() => setCommentsReelId(null)}
          onCountChange={(count) => setMeta((prev) => ({ ...prev, comments: { ...prev.comments, [commentsReelId]: count } }))}
        />
      )}

      {checkoutProduct && (
        <QuickCheckoutSheet product={checkoutProduct} onClose={() => setCheckoutProduct(null)} />
      )}

      <ReelUploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} onUploaded={handleUploaded} />

      {/* Desktop: keep the sheet product reference alive for scroll position (unused direct render guard) */}
      {!loading && !error && !activeReel && activeProduct === null && null}
    </div>
  );
}
