export type RouteId = 'home' | 'thoughts' | 'admin';
export type Lang = 'fr' | 'en';

export interface LocalizedText {
  fr: string;
  en: string;
}

export interface SocialLinks {
  github: string;
  githubUsername: string;
  linkedin: string;
  email: string;
}

export interface ExperienceItem {
  id: string;
  period: LocalizedText;
  role: LocalizedText;
  organization: string;
  location: string;
  highlights: {
    fr: string[];
    en: string[];
  };
  type: 'work' | 'education';
}

export interface ProjectItem {
  id: string;
  name: string;
  description: LocalizedText;
  sourceUrl: string;
  websiteUrl?: string;
  language: string;
  stars: number;
  year?: number;
  topics: string[];
}

export interface ProfileData {
  name: string;
  handle: string;
  domain: string;
  tagline: LocalizedText;
  avatarUrl: string;
  birthIso: string; // 1999-12-13T10:00:00+01:00
  location: string;
  timezone: string;
  online: boolean;
  statusMessage: LocalizedText;
  aboutParagraphs: {
    fr: string[];
    en: string[];
  };
  badges: { label: LocalizedText; tooltip: LocalizedText }[];
  socials: SocialLinks;
  languages: string[];
  frameworks: string[];
  experiences: ExperienceItem[];
  projects: ProjectItem[];
}

export interface Article {
  id: string;
  slug: string;
  title: LocalizedText;
  date: string; // YYYY-MM-DD
  tags: string[];
  published: boolean;
  content: LocalizedText; // Markdown in FR & EN
}

export interface PortfolioState {
  profile: ProfileData;
  articles: Article[];
}
