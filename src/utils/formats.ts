export function safeRating(value?: string | number | null): number | null {
  if (value === null || value === undefined) return null;
  const num = Number(String(value).trim().replace(',', '.'));
  return Number.isFinite(num) && num > 0 ? num : null;
}

export function ratingText(value?: string | number | null): string {
  const n = safeRating(value);
  return n ? n.toFixed(1) : '';
}

export function addedEpoch(value?: string | number | null): number {
  if (value === null || value === undefined) return 0;
  const n = Number(String(value).trim());
  return Number.isFinite(n) ? n : 0;
}

export function yearOf(value?: string | null): string {
  if (!value) return '';
  const candidate = value.trim().slice(0, 4);
  return /^\d{4}$/.test(candidate) ? candidate : '';
}

export function formatSeconds(seconds?: number | null): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return '';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  return h > 0 ? `${h}h ${m}min` : `${m}min`;
}

export function durationText(raw?: string | number | null): string {
  if (raw === null || raw === undefined) return '';
  const value = String(raw).trim();
  if (!value) return '';
  if (/^\d+$/.test(value)) {
    return formatSeconds(Number(value));
  }
  return value;
}

export function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function decodeEpgText(value?: string | null): string {
  if (!value) return '';
  const raw = value.trim();
  if (!raw) return '';
  try {
    const binary = atob(raw);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const decoded = new TextDecoder('utf-8').decode(bytes).trim();
    if (!decoded) return raw;
    // If decoded string contains unexpected control characters, fallback to raw text
    if (/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(decoded)) return raw;
    return decoded;
  } catch {
    return raw;
  }
}

export function safeImageUrl(raw?: string | null, serverBase?: string): string {
  const value = (raw || '').trim();
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith('//')) return `https:${value}`;
  if (serverBase) {
    const base = serverBase.replace(/\/+$/, '');
    return value.startsWith('/') ? `${base}${value}` : `${base}/${value}`;
  }
  return '';
}

export function simpleHash(input: string): string {
  let h = 5381;
  for (let i = 0; i < input.length; i++) {
    h = ((h << 5) + h + input.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(16);
}

export async function hashPin(pin: string): Promise<string> {
  if (!pin) return '';
  try {
    if (window.crypto?.subtle) {
      const data = new TextEncoder().encode(`perrillos:${pin}`);
      const buf = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below
  }
  return `h:${simpleHash(`perrillos:${pin}`)}`;
}

export function normalizeServerUrl(input: string): string | null {
  let value = input.trim();
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) value = `http://${value}`;
  value = value.replace(/\/+$/, '');
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.origin + (parsed.pathname === '/' ? '' : parsed.pathname).replace(/\/+$/, '');
  } catch {
    return null;
  }
}
