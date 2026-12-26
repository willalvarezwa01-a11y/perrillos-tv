import type { Category } from '../types';

const KIDS_KEYWORDS = [
  'kids',
  'infantil',
  'nino',
  'nina',
  'animacion',
  'dibujo',
  'cartoon',
  'family',
  'familiar',
  'disney',
  'nickelodeon',
  'cartoon network',
  'discovery kids',
  'baby',
  'preescolar',
  'junior',
  'teen',
  'aventura',
  'cuento',
  'superheroe',
  'marvel',
  'pixar',
  'dreamworks',
  'anime',
];

const BLOCKED_KEYWORDS = [
  'adult',
  'xxx',
  'erotic',
  'porn',
  'sex',
  '+18',
  '18+',
  'terror',
  'horror',
  'gore',
  'violencia',
  'violence',
  'crimen',
  'crime',
  'narco',
  'guerra',
  'war',
  'sangre',
  'miedo',
  'asesino',
  'slasher',
  'hentai',
  'vicio',
  'droga',
  'drug',
];

export interface PlatformDef {
  label: string;
  keywords: string[];
}

export const PLATFORMS: PlatformDef[] = [
  { label: 'Netflix', keywords: ['netflix'] },
  { label: 'Disney+', keywords: ['disney'] },
  { label: 'Max', keywords: ['hbo', 'max'] },
  { label: 'Prime Video', keywords: ['prime', 'amazon'] },
  { label: 'Apple TV+', keywords: ['apple tv', 'appletv'] },
  { label: 'Paramount+', keywords: ['paramount'] },
  { label: 'Star+', keywords: ['star+', 'star plus'] },
  { label: 'Crunchyroll', keywords: ['crunchyroll'] },
  { label: 'Vix', keywords: ['vix'] },
];

export function normalizeText(value?: string | null): string {
  if (!value) return '';
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Mn}+/gu, '');
}

export function isKidsCategory(name?: string | null): boolean {
  const text = normalizeText(name);
  if (!text) return false;
  if (BLOCKED_KEYWORDS.some((k) => text.includes(k))) return false;
  return KIDS_KEYWORDS.some((k) => text.includes(k));
}

export function isBlockedTitle(title?: string | null): boolean {
  const text = normalizeText(title);
  if (!text) return false;
  return BLOCKED_KEYWORDS.some((k) => text.includes(k));
}

export function filterCategoriesForKids(categories: Category[], kids: boolean): Category[] {
  if (!kids) return categories;
  return categories.filter((c) => isKidsCategory(c.name));
}

export function detectPlatform(title?: string | null, category?: string | null): string | null {
  const haystack = normalizeText(`${title || ''} ${category || ''}`);
  if (!haystack) return null;
  for (const p of PLATFORMS) {
    if (p.keywords.some((k) => haystack.includes(normalizeText(k)))) {
      return p.label;
    }
  }
  return null;
}
