import { createClient } from '@supabase/supabase-js';

const envUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Route browser requests through same-origin /supabase proxy (Vercel rewrite / Vite proxy)
// to avoid ISP-level DNS blocks on *.supabase.co, unless VITE_SUPABASE_USE_DIRECT=true.
const useDirect = import.meta.env.VITE_SUPABASE_USE_DIRECT === 'true';
const supabaseUrl =
  !useDirect && typeof window !== 'undefined' && window.location?.origin
    ? `${window.location.origin}/supabase`
    : envUrl;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Add them to .env.local and restart dev server.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
