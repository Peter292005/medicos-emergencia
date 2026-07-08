import { z } from "zod";
import { MEDICAL_STATUSES, SEX_OPTIONS } from "@/lib/constants";

const cleanText = (max: number) => z.string().trim().max(max)
  .transform((value) => value.replace(/[<>]/g, ""));
const requiredText = (max: number, message = "Este campo es obligatorio") => z.string().trim().min(2, message).max(max)
  .transform((value) => value.replace(/[<>]/g, ""));
const optionalText = (max: number) => cleanText(max).optional().or(z.literal(""));

export const patientSchema = z.object({
  nombre: requiredText(100, "El nombre es obligatorio"),
  apellido: requiredText(100, "El apellido es obligatorio"),
  cedula: optionalText(30),
  edad: z.preprocess((value) => value === "" || value === null ? undefined : value, z.coerce.number().int().min(0).max(130).optional()),
  sexo: z.enum(SEX_OPTIONS).optional().or(z.literal("")),
  fecha_nacimiento: z.string().date().optional().or(z.literal("")),
  estado_medico: z.enum(MEDICAL_STATUSES),
  observaciones_generales: optionalText(1000),
  fecha_ingreso: z.string().min(1, "La fecha de ingreso es obligatoria").refine((value) => !Number.isNaN(Date.parse(value)), "Fecha de ingreso inválida"),
  hospital: optionalText(160),
}).superRefine((data, ctx) => {
  if (data.fecha_nacimiento && typeof data.edad === "number") {
    const birth = new Date(`${data.fecha_nacimiento}T00:00:00`);
    const now = new Date();
    let expected = now.getFullYear() - birth.getFullYear();
    if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) expected--;
    if (Math.abs(expected - data.edad) > 1) ctx.addIssue({ code: "custom", path: ["edad"], message: "La edad no coincide con la fecha de nacimiento" });
  }
});

export const loginSchema = z.object({
  email: z.string().trim().email("Correo inválido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(128),
});

export const userSchema = z.object({
  nombre: requiredText(120),
  email: z.string().trim().email(),
  password: z.string().min(10).max(128),
  rol: z.enum(["medico", "admin"]),
});

export const searchSchema = z.object({
  q: z.string().trim().max(80).transform((v) => v.replace(/[%_,().]/g, " ").replace(/\s+/g, " ")),
  sexo: z.string().trim().max(30).optional().default(""),
  edad: z.coerce.number().int().min(0).max(130).optional(),
  fecha: z.string().date().optional(),
  estado: z.string().trim().max(60).optional().default(""),
  page: z.coerce.number().int().min(1).max(500).default(1),
});

export type PatientInput = z.input<typeof patientSchema>;
