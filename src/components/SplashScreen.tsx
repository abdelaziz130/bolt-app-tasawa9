import { useEffect, useState } from 'react';
import { Store } from 'lucide-react';

const SPLASH_SEEN_KEY = 'tasawa9-splash-seen';
const SPLASH_DURATION_MS = 2000;

export function SplashScreen({ onDone }: { onDone: () => void }) {
  const [imageFailed, setImageFailed] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    sessionStorage.setItem(SPLASH_SEEN_KEY, '1');
    const leaveTimer = setTimeout(() => setLeaving(true), SPLASH_DURATION_MS);
    const doneTimer = setTimeout(onDone, SPLASH_DURATION_MS + 500);
    return () => {
      clearTimeout(leaveTimer);
      clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div
      className={`fixed inset-0 z-[200] flex items-center justify-center bg-white dark:bg-gray-950 transition-opacity duration-500 ${leaving ? 'opacity-0' : 'opacity-100'}`}
      aria-hidden="true"
    >
      {imageFailed ? (
        <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center shadow-2xl animate-slide-up">
          <Store className="w-12 h-12 text-white" />
        </div>
      ) : (
        <img
          src="/9452.png"
          alt="تسوق"
          onError={() => setImageFailed(true)}
          className="w-full h-full object-cover animate-slide-up"
        />
      )}
    </div>
  );
}

export function shouldShowSplash() {
  return sessionStorage.getItem(SPLASH_SEEN_KEY) === null;
}
