import { useEffect, useState } from 'react';
import { Check, Github, Linkedin, Mail } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import type { ProfileData, RouteId } from '../types';

interface SidebarProps {
  profile: ProfileData;
  onNavigate: (route: RouteId) => void;
}

export function Sidebar({ profile, onNavigate }: SidebarProps) {
  const { lang } = usePortfolio();
  const [timeStr, setTimeStr] = useState('--:--:--');
  const [dateStr, setDateStr] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';
    const updateClock = () => {
      if (document.hidden) return;
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString(locale, {
          timeZone: profile.timezone || 'Europe/Paris',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        })
      );
      setDateStr(
        now.toLocaleDateString(locale, {
          timeZone: profile.timezone || 'Europe/Paris',
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        })
      );
    };

    updateClock();
    const id = window.setInterval(updateClock, 1000);
    document.addEventListener('visibilitychange', updateClock);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', updateClock);
    };
  }, [profile.timezone, lang]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.socials.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1600);
    } catch {
      window.location.href = `mailto:${profile.socials.email}`;
    }
  };

  return (
    <aside
      aria-label={lang === 'fr' ? 'Profil et informations rapides' : 'Profile and quick info'}
      className="flex flex-col items-center gap-4 lg:sticky lg:top-8 h-fit"
    >
      <a
        href="/"
        onClick={(e) => {
          e.preventDefault();
          onNavigate('home');
        }}
        aria-label={lang === 'fr' ? `Retour à l'accueil — ${profile.name}` : `Back to home — ${profile.name}`}
        className="group block rounded-full focus-visible:outline-2 focus-visible:outline-peach focus-visible:outline-offset-4"
      >
        <img
          src={profile.avatarUrl}
          alt={lang === 'fr' ? `Avatar de ${profile.name}` : `${profile.name}'s avatar`}
          width={156}
          height={156}
          fetchPriority="high"
          className="size-36 lg:size-40 rounded-full object-cover border-2 border-surface0 group-hover:border-peach shadow-md transition-transform duration-500 group-hover:scale-105 group-hover:rotate-3"
        />
      </a>

      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3 w-full">
        {/* Socials */}
        <section className="panel-card has-tab side !p-2.5">
          <span className="panel-tab" aria-hidden="true">
            {lang === 'fr' ? 'réseaux' : 'socials'}
          </span>
          <h2 className="sr-only">{lang === 'fr' ? 'Réseaux sociaux et contact' : 'Social links and contact'}</h2>
          <ul className="grid grid-cols-3 gap-1">
            <li>
              <a
                href={profile.socials.github}
                target="_blank"
                rel="noopener noreferrer"
                data-tooltip="GitHub"
                aria-label="GitHub"
                className="flex justify-center items-center py-2 rounded hover:bg-surface0/60 hover:text-peach transition-colors"
              >
                <Github className="size-5" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href={profile.socials.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                data-tooltip="LinkedIn"
                aria-label="LinkedIn"
                className="flex justify-center items-center py-2 rounded hover:bg-surface0/60 hover:text-blue transition-colors"
              >
                <Linkedin className="size-5" aria-hidden="true" />
              </a>
            </li>
            <li>
              <button
                type="button"
                onClick={handleCopyEmail}
                data-tooltip={
                  copiedEmail
                    ? lang === 'fr'
                      ? 'Email copié !'
                      : 'Email copied!'
                    : profile.socials.email
                }
                aria-label={
                  lang === 'fr'
                    ? `Copier l'adresse email ${profile.socials.email}`
                    : `Copy email address ${profile.socials.email}`
                }
                className="w-full flex justify-center items-center py-2 rounded hover:bg-surface0/60 hover:text-green transition-colors cursor-pointer"
              >
                {copiedEmail ? (
                  <Check className="size-5 text-green" aria-hidden="true" />
                ) : (
                  <Mail className="size-5" aria-hidden="true" />
                )}
              </button>
            </li>
          </ul>
        </section>

        {/* Clock */}
        <section className="panel-card has-tab side">
          <span className="panel-tab" aria-hidden="true">
            {lang === 'fr' ? 'horloge' : 'clock'}
          </span>
          <h2 className="sr-only">{lang === 'fr' ? 'Heure locale' : 'Local time'}</h2>
          <p className="font-bold text-lg tabular-nums text-text leading-tight">{timeStr}</p>
          <p className="text-xs text-subtext0 mt-0.5 capitalize">{dateStr}</p>
        </section>

        {/* Status */}
        <section className="panel-card has-tab side">
          <span className="panel-tab" aria-hidden="true">
            {lang === 'fr' ? 'statut' : 'status'}
          </span>
          <h2 className="sr-only">{lang === 'fr' ? 'Statut de disponibilité' : 'Availability status'}</h2>
          <div
            className="flex justify-center items-center absolute -top-2 right-2.5"
            aria-hidden="true"
          >
            <span
              className={`size-3.5 rounded-full ${profile.online ? 'bg-green' : 'bg-red'}`}
            />
            {profile.online && (
              <span className="size-3.5 rounded-full absolute bg-green animate-ping opacity-75" />
            )}
          </div>
          <p className="text-sm leading-snug">
            <span>{lang === 'fr' ? 'JE SUIS ' : "I'M "}</span>
            <span className={`font-black ${profile.online ? 'text-green' : 'text-red'}`}>
              {profile.online
                ? lang === 'fr'
                  ? 'DISPO'
                  : 'AVAILABLE'
                : lang === 'fr'
                  ? 'OCCUPÉ'
                  : 'BUSY'}
              .
            </span>
          </p>
          <p className="text-overlay2 text-xs mt-1 font-sans">{profile.statusMessage[lang]}</p>
        </section>
      </div>
    </aside>
  );
}
