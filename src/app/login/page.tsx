import { HeartPulse, ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/login-form";
import { getSessionProfile } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { BackButton } from "@/components/back-button";

export const metadata = { title: "Acceso médico" };
export const dynamic = "force-dynamic";
export default async function LoginPage() {
  if (await getSessionProfile()) redirect("/medico");
  return <main className="login-wrap"><div className="login-stack"><BackButton/><section className="card login-card">
    <span className="brand-mark"><HeartPulse /></span><h1>Acceso médico</h1><p>Ingrese con sus credenciales de personal autorizado.</p>
    {!isSupabaseConfigured() && <div className="config-box">Configure las variables de Supabase en <span className="mono">.env.local</span> para habilitar el acceso.</div>}
    <LoginForm /><p className="subtle" style={{display:"flex",gap:7,alignItems:"center",marginTop:22}}><ShieldCheck size={15}/> Acceso protegido y actividad auditada.</p>
  </section></div></main>;
}
