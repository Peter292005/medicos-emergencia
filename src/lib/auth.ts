import { redirect } from "next/navigation";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

export async function getSessionProfile() {
  if (!isSupabaseConfigured()) return null;
  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("id,nombre,rol").eq("id", user.id).single();
  if (!profile || !["medico", "admin"].includes(profile.rol)) return null;
  return { user, profile: profile as { id: string; nombre: string | null; rol: Role } };
}

export async function requireMedicalUser(requiredRole?: Role) {
  const session = await getSessionProfile();
  if (!session) redirect("/login");
  if (requiredRole === "admin" && session.profile.rol !== "admin") redirect("/medico");
  return session;
}

