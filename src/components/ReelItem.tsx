import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Volume2, VolumeX, Play, ShoppingBag, Store, Heart, MessageCircle, Share2, BadgeCheck } from 'lucide-react';
import type { Reel } from '@/lib/types';
import { formatPrice } from '@/lib/formatters';

interface ReelItemProps {
  reel: Reel;
  active: boolean;
  muted: boolean;
  onToggleMute: () => void;
  likeCount: number;
  likedByMe: boolean;
  commentCount: number;
  onToggleLike: () => void;
  onOpenComments: () => void;
  onShare: () => void;
  onBuyNow: () => void;
  storeVerified: boolean;
}

export function ReelItem({
  reel, active, muted, onToggleMute,
  likeCount, likedByMe, commentCount,
  onToggleLike, onOpenComments, onShare, onBuyNow, storeVerified,
}: ReelItemProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const [bounce, setBounce] = useState(false);
  const product = reel.product;
  const store = product?.store ?? null;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (active) {
      setPaused(false);
      video.play().catch(() => setPaused(true));
    } else {
      video.pause();
    }
  }, [active]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(() => setPaused(false)).catch(() => setPaused(true));
    } else {
      video.pause();
      setPaused(true);
    }
  };

  const handleLike = () => {
    if (!likedByMe) {
      setBounce(true);
      setTimeout(() => setBounce(false), 450);
    }
    onToggleLike();
  };

  return (
    <section className="relative h-full w-full snap-start snap-always overflow-hidden bg-black md:my-2 md:rounded-2xl md:overflow-hidden">
      {failed ? (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-white/70">تعذر تحميل هذا الفيديو</div>
      ) : (
        <video
          ref={videoRef}
          src={reel.video_url}
          className="absolute inset-0 h-full w-full object-cover"
          loop
          playsInline
          muted={muted}
          preload={active ? 'auto' : 'metadata'}
          onClick={togglePlayback}
          onError={() => setFailed(true)}
        />
      )}

      {!failed && paused && (
        <button onClick={togglePlayback} aria-label="تشغيل" className="absolute inset-0 m-auto z-10 flex h-16 w-16 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm">
          <Play className="h-8 w-8 fill-white" />
        </button>
      )}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/30" />

      <button
        onClick={onToggleMute}
        aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
        className="absolute top-4 left-4 z-10 flex h-10 items-center justify-center rounded-full bg-black/40 px-3 text-white backdrop-blur-sm transition-colors hover:bg-black/60"
      >
        {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
      </button>

      {/* Side action stack — left side, never collides with right-aligned Arabic text */}
      <div className="absolute left-3 bottom-28 z-20 flex flex-col items-center gap-5">
        <Link
          to={store ? `/store/${store.slug}` : '/profile'}
          className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-white/70 bg-white/20 backdrop-blur-sm transition-transform hover:scale-110"
          aria-label="زيارة المتجر"
        >
          {store?.logo_url ? (
            <img src={store.logo_url} alt={store.name} className="h-full w-full object-cover" />
          ) : (
            <Store className="h-5 w-5 text-white" />
          )}
        </Link>

        <div className="flex flex-col items-center gap-1">
          <button
            onClick={handleLike}
            aria-label="إعجاب"
            className={`flex h-11 w-11 items-center justify-center rounded-full bg-black/35 backdrop-blur-sm transition-all hover:bg-black/50 ${bounce ? 'animate-bounce-in' : ''}`}
          >
            <Heart className={`h-6 w-6 transition-all ${likedByMe ? 'fill-red-500 text-red-500 scale-110' : 'text-white'}`} />
          </button>
          <span className="text-xs font-bold text-white drop-shadow">{likeCount}</span>
        </div>

        <div className="flex flex-col items-center gap-1">
          <button
            onClick={onOpenComments}
            aria-label="تعليق"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition-all hover:bg-black/50"
          >
            <MessageCircle className="h-6 w-6" />
          </button>
          <span className="text-xs font-bold text-white drop-shadow">{commentCount}</span>
        </div>

        <button
          onClick={onShare}
          aria-label="مشاركة"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition-all hover:bg-black/50"
        >
          <Share2 className="h-6 w-6" />
        </button>
      </div>

      {/* Bottom overlay: RTL text right-aligned, clear of the left action stack */}
      <div className="absolute bottom-0 right-3 left-16 z-10 bg-gradient-to-t from-black/95 via-black/50 to-transparent pt-16 pb-4 px-1">
        {store && (
          <p className="mb-1 flex items-center justify-end gap-1.5 text-sm font-bold text-white">
            {storeVerified && <BadgeCheck className="h-4 w-4 text-sky-400" />}
            <span>{store.name}</span>
          </p>
        )}
        {reel.caption && <p className="mb-2 text-right text-sm leading-relaxed text-white/90">{reel.caption}</p>}

        {product && (
          <div className="flex items-center gap-3 rounded-2xl border border-white/20 bg-white/15 p-2.5 backdrop-blur-md">
            <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-xl bg-white/20">
              {product.images[0] ? (
                <img src={product.images[0]} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center"><Store className="h-6 w-6 text-white/70" /></div>
              )}
            </div>
            <div className="min-w-0 flex-1 text-right">
              <p className="truncate text-sm font-semibold text-white">{product.title}</p>
              <p className="text-sm font-bold text-white">{formatPrice(Number(product.price))}</p>
            </div>
            <button
              onClick={onBuyNow}
              className="flex flex-shrink-0 items-center gap-1.5 rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
            >
              <ShoppingBag className="h-4 w-4" /> شراء الآن
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
