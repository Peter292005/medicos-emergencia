import Link from "next/link";
import { ArrowRight, BadgeCheck, HeartPulse, Search, ShieldCheck, Stethoscope } from "lucide-react";
import { RegistrationSuccess } from "@/components/registration-success";

export default async function Home({ searchParams }: { searchParams: Promise<{ registro?: string }> }) {
  const { registro } = await searchParams;
  return <main>
    {registro === "exitoso" && <RegistrationSuccess/>}
    <section className="hero">
      <div className="eyebrow"><span /> INFORMACIÓN VERIFICADA Y ACTUALIZADA</div>
      <h1>Encuentra a tus <em>familiares</em><br />y seres queridos.</h1>
      <p className="hero-copy">Un portal seguro para facilitar la búsqueda de pacientes durante situaciones de emergencia.</p>
      <div className="hero-actions">
        <Link href="/buscar" className="button primary"><Search size={20} /> Buscar paciente <ArrowRight size={18} /></Link>
        <Link href="/login" className="button secondary"><Stethoscope size={20} /> Acceso personal médico</Link>
      </div>
      <div className="trust-row"><span><BadgeCheck size={18}/> Acceso público</span><span><ShieldCheck size={18}/> Datos protegidos</span><span><HeartPulse size={18}/> Actualización médica</span></div>
    </section>
    <section className="notice-wrap"><div className="notice-card"><div className="notice-icon"><HeartPulse /></div><div><h2>Información importante</h2><p>Esta página fue creada para facilitar la búsqueda de familiares y conocidos en situación de emergencia. La información es actualizada por personal médico autorizado.</p></div></div></section>
    <section className="steps"><p className="section-label">PROCESO SIMPLE</p><h2>Encuentra información en segundos</h2><div className="step-grid">
      <article><span>01</span><Search/><h3>Ingresa los datos</h3><p>Busca por nombre, apellido, cédula, edad o fecha de nacimiento.</p></article>
      <article><span>02</span><BadgeCheck/><h3>Revisa los resultados</h3><p>Consulta información verificada y el estado médico actualizado.</p></article>
      <article><span>03</span><HeartPulse/><h3>Ubica el centro</h3><p>Identifica el hospital o centro médico donde se encuentra.</p></article>
    </div></section>
  </main>;
}
