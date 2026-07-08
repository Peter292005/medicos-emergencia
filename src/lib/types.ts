export type Role = "medico" | "admin";

export type Patient = {
  id: string;
  nombre: string;
  apellido: string;
  cedula: string | null;
  edad: number | null;
  sexo: string | null;
  fecha_nacimiento: string | null;
  estado_medico: string;
  observaciones_generales: string | null;
  fecha_ingreso: string;
  hospital: string | null;
  creado_por: string | null;
  actualizado_por: string | null;
  created_at: string;
  updated_at: string;
};

export type PublicPatient = Pick<Patient,
  "id" | "nombre" | "apellido" | "cedula" | "edad" | "sexo" |
  "fecha_nacimiento" | "estado_medico" | "observaciones_generales" |
  "hospital" | "updated_at"
>;

