/**
 * Shared Supabase configuration helpers safe for both browser and server bundles.
 * Note: Client bundles require NEXT_PUBLIC_* variables to be present at build time.
 */

const PLACEHOLDER_URL = 'https://placeholder-project.supabase.co';
const PLACEHOLDER_KEY = 'placeholder-anon-key';

const PLACEHOLDER_MARKERS = ['placeholder', 'your_supabase', 'your-project'];

export interface SupabaseConfig {
  url: string;
  key: string;
  isConfigured: boolean;
}

export function isValidSupabaseUrl(url?: string | null): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return false;
  }
  const lower = trimmed.toLowerCase();
  return !PLACEHOLDER_MARKERS.some((marker) => lower.includes(marker));
}

export function isValidSupabaseKey(key?: string | null): key is string {
  if (!key) return false;
  const trimmed = key.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  return !PLACEHOLDER_MARKERS.some((marker) => lower.includes(marker));
}

export function getSupabaseConfig(): SupabaseConfig {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const rawKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY;

  if (isValidSupabaseUrl(rawUrl) && isValidSupabaseKey(rawKey)) {
    return {
      url: rawUrl.trim().replace(/\/$/, ''),
      key: rawKey.trim(),
      isConfigured: true,
    };
  }

  return {
    url: PLACEHOLDER_URL,
    key: PLACEHOLDER_KEY,
    isConfigured: false,
  };
}
