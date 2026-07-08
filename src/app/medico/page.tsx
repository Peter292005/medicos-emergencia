import Link from "next/link";
import { Plus, Search, Users } from "lucide-react";
import { requireMedicalUser } from "@/lib/auth";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { MEDICAL_STATUSES } from "@/lib/constants";
import { MedicalNav } from "@/components/medical-nav";
import type { Patient } from "@/lib/types";
import { BackButton } from "@/components/back-button";

export const metadata = { title: "Panel médico" }; export const dynamic = "force-dynamic";
export default async function MedicalPage({ searchParams }: { searchParams: Promise<Record<string,string|undefined>> }) {
  const { profile } = await requireMedicalUser(); const params = await searchParams;
  const supabase = await getSupabaseServerClient();
  let query = supabase.from("patients").select("*").order("updated_at", { ascending:false }).limit(100);
  const q = (params.q ?? "").replace(/[%_,().]/g," ").slice(0,80);
  if (q) query = query.or(`nombre.ilike.%${q}%,apellido.ilike.%${q}%,cedula.ilike.%${q}%`);
  if (params.estado) query = query.eq("estado_medico", params.estado);
  if (params.sexo) query = query.eq("sexo", params.sexo);
  const { data, error } = await query; const patients = (data ?? []) as Patient[];
  return <main className="page-shell"><div className="page-container">
    <BackButton/>
    <MedicalNav role={profile.rol}/>
    <div className="dashboard-bar"><div className="page-title" style={{margin:0}}><p>PERSONAL AUTORIZADO</p><h1>Panel de pacientes</h1><span className="subtle">Sesión: {profile.nombre ?? "Personal médico"}</span></div><div className="dashboard-actions"><Link href="/medico/pacientes/nuevo" className="button primary"><Plus size={18}/> Registrar paciente</Link></div></div>
    {params.deleted && <div className="success-box">Paciente eliminado y acción registrada en auditoría.</div>}
    <form className="card filters">
      <div><label className="filter-label" htmlFor="q">BUSCAR</label><input className="search-input" id="q" name="q" defaultValue={params.q} placeholder="Nombre, apellido o cédula" /></div>
      <div><label className="filter-label" htmlFor="estado">ESTADO</label><select className="search-input" id="estado" name="estado" defaultValue={params.estado}><option value="">Todos</option>{MEDICAL_STATUSES.map(v=><option key={v}>{v}</option>)}</select></div>
      <div><label className="filter-label" htmlFor="sexo">SEXO</label><select className="search-input" id="sexo" name="sexo" defaultValue={params.sexo}><option value="">Todos</option><option>Femenino</option><option>Masculino</option><option>Otro</option><option>No especificado</option></select></div>
      <button className="button primary"><Search size={17}/> Filtrar</button><Link href="/medico" className="button secondary">Limpiar</Link>
    </form>
    <section className="card table-card">
      {error ? <div className="empty">No se pudo cargar la lista de pacientes.</div> : patients.length === 0 ? <div className="empty"><Users size={38}/><strong>No hay pacientes para mostrar</strong><p>Registre uno nuevo o cambie los filtros.</p></div> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Paciente</th><th>Cédula</th><th>Edad / Sexo</th><th>Estado</th><th>Hospital</th><th>Actualizado</th><th></th></tr></thead><tbody>{patients.map(p=><tr key={p.id}><td><div className="patient-name">{p.nombre} {p.apellido}</div><span className="subtle">Ingreso: {new Date(p.fecha_ingreso).toLocaleDateString("es-VE")}</span></td><td className="mono">{p.cedula || "—"}</td><td>{p.edad ?? "—"} / {p.sexo ?? "—"}</td><td><span className={`status ${["Crítico","Fallecido"].includes(p.estado_medico)?"critical":""}`}>{p.estado_medico}</span></td><td>{p.hospital || "—"}</td><td>{new Date(p.updated_at).toLocaleString("es-VE",{dateStyle:"short",timeStyle:"short"})}</td><td><Link className="text-button" href={`/medico/pacientes/${p.id}`}>Ver / editar</Link></td></tr>)}</tbody></table></div>}
    </section>
  </div></main>;
}
