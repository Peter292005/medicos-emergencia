import { CsvImporter } from "@/components/csv-importer"; import { MedicalNav } from "@/components/medical-nav"; import { requireMedicalUser } from "@/lib/auth";
export const metadata={title:"Importar pacientes"};
export const dynamic="force-dynamic";
export default async function ImportPage(){const{profile}=await requireMedicalUser("admin");return <main className="page-shell"><div className="page-container" style={{maxWidth:900}}><MedicalNav role={profile.rol}/><div className="page-title"><p>IMPORTACIÓN SEGURA</p><h1>Importar pacientes desde CSV</h1><p>Descargue la plantilla, complete los datos y valide antes de incorporar los registros.</p></div><CsvImporter/></div></main>}
