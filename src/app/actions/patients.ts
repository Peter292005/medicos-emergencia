"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMedicalUser } from "@/lib/auth";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { patientSchema } from "@/lib/validation";
import type { ActionState } from "@/app/actions/auth";

function normalizePatient(data: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, value === "" ? null : value]));
}

export async function createPatientAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireMedicalUser();
  const parsed = patientSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(". ") };
  const supabase = await getSupabaseServerClient();
  const payload = { ...normalizePatient(parsed.data), creado_por: session.user.id, actualizado_por: session.user.id };
  const { error } = await supabase.from("patients").insert(payload);
  if (error) return { error: error.code === "23505" ? "Ya existe un paciente con esa cédula" : "No se pudo registrar el paciente" };
  revalidatePath("/"); revalidatePath("/medico");
  redirect("/?registro=exitoso");
}

export async function updatePatientAction(id: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireMedicalUser();
  const parsed = patientSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(". ") };
  const supabase = await getSupabaseServerClient();
  const { error } = await supabase.from("patients").update({ ...normalizePatient(parsed.data), actualizado_por: session.user.id }).eq("id", id);
  if (error) return { error: error.code === "23505" ? "Ya existe un paciente con esa cédula" : "No se pudieron guardar los cambios" };
  revalidatePath("/medico"); revalidatePath(`/medico/pacientes/${id}`);
  return { success: "Cambios guardados correctamente" };
}

export async function deletePatientAction(id: string) {
  await requireMedicalUser("admin");
  const supabase = await getSupabaseServerClient();
  const { error } = await supabase.from("patients").delete().eq("id", id);
  if (error) throw new Error("No se pudo eliminar el paciente");
  revalidatePath("/medico");
  redirect("/medico?deleted=1");
}

export async function importPatientsAction(rows: unknown[]): Promise<{ imported: number; errors: string[] }> {
  const session = await requireMedicalUser("admin");
  if (!Array.isArray(rows) || rows.length > 500) return { imported: 0, errors: ["El archivo debe contener entre 1 y 500 filas"] };
  const supabase = await getSupabaseServerClient();
  const valid: Record<string, unknown>[] = [];
  const errors: string[] = [];
  rows.forEach((row, index) => {
    const parsed = patientSchema.safeParse(row);
    if (!parsed.success) errors.push(`Fila ${index + 2}: ${parsed.error.issues.map((i) => i.message).join(", ")}`);
    else valid.push({ ...normalizePatient(parsed.data), creado_por: session.user.id, actualizado_por: session.user.id });
  });
  let imported = 0;
  for (let index = 0; index < valid.length; index += 50) {
    const batch = valid.slice(index, index + 50);
    const { data, error } = await supabase.rpc("import_patients_batch", { p_rows: batch });
    if (error) errors.push(`Lote ${Math.floor(index / 50) + 1}: ${error.message}`);
    else imported += Number(data ?? 0);
  }
  revalidatePath("/medico");
  return { imported, errors };
}
