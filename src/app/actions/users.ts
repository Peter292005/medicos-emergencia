"use server";

import { revalidatePath } from "next/cache";
import { requireMedicalUser } from "@/lib/auth";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { userSchema } from "@/lib/validation";
import type { ActionState } from "@/app/actions/auth";

export async function createMedicalUserAction(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireMedicalUser("admin");
  const parsed = userSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  try {
    const admin = getSupabaseAdminClient();
    const { data, error } = await admin.auth.admin.createUser({ email: parsed.data.email, password: parsed.data.password, email_confirm: true });
    if (error || !data.user) return { error: error?.message ?? "No se pudo crear el usuario" };
    const { error: profileError } = await admin.from("profiles").upsert({ id: data.user.id, nombre: parsed.data.nombre, rol: parsed.data.rol });
    if (profileError) { await admin.auth.admin.deleteUser(data.user.id); return { error: "No se pudo asignar el perfil" }; }
    revalidatePath("/admin/usuarios");
    return { success: "Usuario médico creado" };
  } catch (error) { return { error: error instanceof Error ? error.message : "Configuración incompleta" }; }
}
