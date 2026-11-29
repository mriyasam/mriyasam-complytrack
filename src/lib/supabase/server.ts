import 'server-only';
import { createServerClient } from '@supabase/ssr';
import type { Database } from './database.types';
import { cookies } from 'next/headers';
export function authConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}
export async function supabaseServer() {
  const jar = await cookies();
  return createServerClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookieOptions: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' },
    cookies: { getAll: () => jar.getAll(), setAll: items => {
      try { items.forEach(({ name, value, options }) => jar.set(name, value, options)); }
      catch { /* Server components cannot write cookies; actions and callback can. */ }
    } },
  });
}
