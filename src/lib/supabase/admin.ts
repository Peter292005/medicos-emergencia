import "server-only";
import { createClient } from "@supabase/supabase-js";

export function getSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("La gestión de usuarios requiere SUPABASE_SERVICE_ROLE_KEY en el servidor");
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

