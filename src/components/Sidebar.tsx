import { useEffect, useState } from 'react';
import { Github, Linkedin, Mail } from 'lucide-react';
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
          src={
            profile.avatarUrl.includes('avatars.githubusercontent.com') && !profile.avatarUrl.includes('s=')
              ? `${profile.avatarUrl}${profile.avatarUrl.includes('?') ? '&' : '?'}s=288`
              : profile.avatarUrl
          }
          alt={lang === 'fr' ? `Avatar de ${profile.name}` : `${profile.name}'s avatar`}
          width={156}
          height={156}
          fetchPriority="high"
          className="size-36 lg:size-40 rounded-full object-cover border-2 border-surface0 group-hover:border-peach shadow-md transition-transform duration-500 group-hover:scale-105 group-hover:rotate-3"
        />
      </a>

      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3 w-full">
        {/* Socials */}
        <section className="panel-card has-tab side !p-2.5" aria-labelledby="sidebar-socials">
          <h2 id="sidebar-socials" className="panel-tab">
            {lang === 'fr' ? 'réseaux' : 'socials'}
          </h2>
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
              <a
                href={`mailto:${profile.socials.email}`}
                data-tooltip={profile.socials.email}
                aria-label={
                  lang === 'fr'
                    ? `Envoyer un email à ${profile.socials.email}`
                    : `Send an email to ${profile.socials.email}`
                }
                className="w-full flex justify-center items-center py-2 rounded hover:bg-surface0/60 hover:text-green transition-colors"
              >
                <Mail className="size-5" aria-hidden="true" />
              </a>
            </li>
          </ul>
        </section>

        {/* Clock */}
        <section className="panel-card has-tab side" aria-labelledby="sidebar-clock">
          <h2 id="sidebar-clock" className="panel-tab">
            {lang === 'fr' ? 'horloge' : 'clock'}
          </h2>
          <p className="font-bold text-lg tabular-nums text-text leading-tight">{timeStr}</p>
          <p className="text-xs text-subtext0 mt-0.5 capitalize">{dateStr}</p>
        </section>

        {/* Status */}
        <section className="panel-card has-tab side" aria-labelledby="sidebar-status">
          <h2 id="sidebar-status" className="panel-tab">
            {lang === 'fr' ? 'statut' : 'status'}
          </h2>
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
