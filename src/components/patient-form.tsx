"use client";
import { useActionState } from "react";
import Link from "next/link";
import { Save } from "lucide-react";
import { MEDICAL_STATUSES, SEX_OPTIONS } from "@/lib/constants";
import type { Patient } from "@/lib/types";
import { createPatientAction, updatePatientAction } from "@/app/actions/patients";

function toLocalInput(value?: string | null) { if (!value) return ""; const d = new Date(value); const offset = d.getTimezoneOffset(); return new Date(d.getTime() - offset * 60000).toISOString().slice(0,16); }

export function PatientForm({ patient }: { patient?: Patient }) {
  const bound = patient ? updatePatientAction.bind(null, patient.id) : createPatientAction;
  const [state, action, pending] = useActionState(bound, null);
  return <form action={action} className="card card-pad">
    {state?.error && <div className="error-box" role="alert">{state.error}</div>}{state?.success && <div className="success-box">{state.success}</div>}
    <div className="form-grid">
      <div className="field"><label htmlFor="nombre">Nombre *</label><input id="nombre" name="nombre" required defaultValue={patient?.nombre} /></div>
      <div className="field"><label htmlFor="apellido">Apellido *</label><input id="apellido" name="apellido" required defaultValue={patient?.apellido} /></div>
      <div className="field"><label htmlFor="cedula">Cédula</label><input id="cedula" name="cedula" defaultValue={patient?.cedula ?? ""} placeholder="V-12.345.678" /></div>
      <div className="field"><label htmlFor="edad">Edad</label><input id="edad" name="edad" type="number" min="0" max="130" defaultValue={patient?.edad ?? ""} /></div>
      <div className="field"><label htmlFor="sexo">Sexo</label><select id="sexo" name="sexo" defaultValue={patient?.sexo ?? "No especificado"}>{SEX_OPTIONS.map(v=><option key={v}>{v}</option>)}</select></div>
      <div className="field"><label htmlFor="fecha_nacimiento">Fecha de nacimiento</label><input id="fecha_nacimiento" name="fecha_nacimiento" type="date" defaultValue={patient?.fecha_nacimiento ?? ""} /></div>
      <div className="field"><label htmlFor="estado_medico">Estado médico *</label><select id="estado_medico" name="estado_medico" defaultValue={patient?.estado_medico ?? "No especificado"}>{MEDICAL_STATUSES.map(v=><option key={v}>{v}</option>)}</select></div>
      <div className="field"><label htmlFor="fecha_ingreso">Fecha de ingreso *</label><input id="fecha_ingreso" name="fecha_ingreso" type="datetime-local" required defaultValue={toLocalInput(patient?.fecha_ingreso ?? new Date().toISOString())} /></div>
      <div className="field full"><label htmlFor="hospital">Hospital o centro médico</label><input id="hospital" name="hospital" defaultValue={patient?.hospital ?? ""} /></div>
      <div className="field full"><label htmlFor="observaciones_generales">Observaciones generales públicas</label><textarea id="observaciones_generales" name="observaciones_generales" maxLength={1000} defaultValue={patient?.observaciones_generales ?? ""} /><span className="subtle">No incluya diagnósticos privados ni información que no deba mostrarse públicamente.</span></div>
    </div>
    <div className="form-actions"><Link className="button secondary" href="/medico">Cancelar</Link><button className="button primary" disabled={pending}><Save size={18}/>{pending ? "Guardando…" : "Guardar paciente"}</button></div>
  </form>;
}
