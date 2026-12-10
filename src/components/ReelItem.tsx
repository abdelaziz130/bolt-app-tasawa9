import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Volume2, VolumeX, Play, ShoppingBag, Store } from 'lucide-react';
import type { Reel } from '@/lib/types';
import { formatPrice } from '@/lib/formatters';

interface ReelItemProps {
  reel: Reel;
  active: boolean;
  muted: boolean;
  onToggleMute: () => void;
}

export function ReelItem({ reel, active, muted, onToggleMute }: ReelItemProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const product = reel.product;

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

  return (
    <section className="relative h-full w-full snap-start snap-always overflow-hidden bg-black">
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
        <button onClick={togglePlayback} aria-label="تشغيل" className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm">
          <Play className="h-8 w-8 fill-white" />
        </button>
      )}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/30" />

      <button
        onClick={onToggleMute}
        aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
        className="absolute top-4 left-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/60"
      >
        {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
      </button>

      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-3 p-5 pb-6">
        {reel.caption && <p className="max-w-[80%] text-sm leading-relaxed text-white drop-shadow">{reel.caption}</p>}

        {product && (
          <div className="flex items-center gap-3 rounded-2xl bg-white/15 p-3 backdrop-blur-md">
            <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-xl bg-white/20">
              {product.images[0] ? (
                <img src={product.images[0]} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center"><Store className="h-6 w-6 text-white/70" /></div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{product.title}</p>
              <p className="flex items-center gap-1 truncate text-xs text-white/75">
                <Store className="h-3 w-3" /> {product.store?.name}
              </p>
              <p className="text-sm font-bold text-white">{formatPrice(Number(product.price))}</p>
            </div>
            <Link
              to={`/product/${product.id}`}
              className="flex flex-shrink-0 items-center gap-1.5 rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
            >
              <ShoppingBag className="h-4 w-4" /> شراء الآن
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
