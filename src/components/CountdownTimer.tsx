import { useEffect, useState } from 'react';

interface CountdownProps {
  endTime: string;
  className?: string;
}

function pad(n: number): string {
  return n.toString().padStart(2, '0');
}

export function CountdownTimer({ endTime, className = '' }: CountdownProps) {
  const [remaining, setRemaining] = useState(() => calculateRemaining());

  function calculateRemaining() {
    const diff = new Date(endTime).getTime() - Date.now();
    if (diff <= 0) return null;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    return { days, hours, minutes, seconds };
  }

  useEffect(() => {
    const interval = setInterval(() => {
      const r = calculateRemaining();
      setRemaining(r);
      if (!r) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [endTime]);

  if (!remaining) return null;

  return (
    <div className={`flex items-center gap-1.5 text-sm font-semibold ${className}`}>
      <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400">
        <span className="bg-red-600/10 px-2 py-1 rounded-lg text-center tabular-nums">
          {remaining.days > 0 ? `${remaining.days}ي ` : ''}
          {pad(remaining.hours)}:
          {pad(remaining.minutes)}:
          {pad(remaining.seconds)}
        </span>
      </span>
    </div>
  );
}
