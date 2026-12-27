'use client';

import { useEffect, useState } from 'react';

function remaining(target: string) {
  return Math.max(0, new Date(target).getTime() - Date.now());
}

export function Countdown({ target }: { target: string }) {
  const [value, setValue] = useState<number | null>(null);
  useEffect(() => {
    const update = () => setValue(remaining(target));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [target]);
  if (value === null) return <span className="countdown">Chargement…</span>;
  const days = Math.floor(value / 86_400_000);
  const hours = Math.floor((value / 3_600_000) % 24);
  const minutes = Math.floor((value / 60_000) % 60);
  const seconds = Math.floor((value / 1000) % 60);
  return (
    <div className="countdown" aria-label={`${days} jours, ${hours} heures, ${minutes} minutes et ${seconds} secondes`}>
      <span><strong>{days}</strong> j</span>
      <span><strong>{hours}</strong> h</span>
      <span><strong>{minutes}</strong> min</span>
      <span><strong>{seconds}</strong> s</span>
    </div>
  );
}
