import { useEffect, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';

const MS_IN_YEAR = 365.2425 * 24 * 60 * 60 * 1000;

function computeAge(birthMs: number): string {
  const diff = Math.max(0, Date.now() - birthMs);
  return (diff / MS_IN_YEAR).toFixed(9);
}

export function AgeCounter({ birthIso }: { birthIso: string }) {
  const { lang } = usePortfolio();
  const birthMs = Date.parse(birthIso) || Date.parse('1999-12-13T10:00:00+01:00');
  const [age, setAge] = useState<string>(() => computeAge(birthMs));

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      setAge(Math.floor(Math.max(0, Date.now() - birthMs) / MS_IN_YEAR).toString());
      return;
    }

    let rafId = 0;
    let lastUpdate = 0;
    const intervalMs = 75;

    const tick = (now: number) => {
      if (!document.hidden && now - lastUpdate >= intervalMs) {
        lastUpdate = now;
        setAge(computeAge(birthMs));
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const handleVisibility = () => {
      if (!document.hidden) {
        setAge(computeAge(birthMs));
      }
    };

    rafId = window.requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [birthMs]);

  const birthLabel = new Date(birthMs).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    timeZone: 'Europe/Paris'
  });

  return (
    <span
      className="font-mono text-peach font-semibold tabular-nums"
      title={lang === 'fr' ? `Né le ${birthLabel}` : `Born on ${birthLabel}`}
    >
      {age}
    </span>
  );
}
