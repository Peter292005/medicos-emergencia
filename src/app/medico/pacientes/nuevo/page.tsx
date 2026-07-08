import { PatientForm } from "@/components/patient-form"; import { MedicalNav } from "@/components/medical-nav"; import { requireMedicalUser } from "@/lib/auth"; import { BackButton } from "@/components/back-button";
export const metadata={title:"Registrar paciente"};
export const dynamic="force-dynamic";
export default async function NewPatientPage(){const {profile}=await requireMedicalUser();return <main className="page-shell"><div className="page-container" style={{maxWidth:900}}><BackButton/><MedicalNav role={profile.rol}/><div className="page-title"><p>NUEVO REGISTRO</p><h1>Registrar paciente</h1><p>Los campos marcados con * son obligatorios.</p></div><PatientForm/></div></main>}
