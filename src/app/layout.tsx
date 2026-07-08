import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { HeartPulse } from "lucide-react";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Red de Emergencia | Búsqueda de pacientes", template: "%s | Red de Emergencia" },
  description: "Portal de información para localizar pacientes durante una emergencia hospitalaria.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${geist.variable} ${mono.variable}`}>
      <body>
        <header className="site-header">
          <Link href="/" className="brand"><span className="brand-mark"><HeartPulse size={22} /></span><span>Red de <strong>Emergencia</strong></span></Link>
          <nav aria-label="Navegación principal"><Link href="/buscar">Buscar paciente</Link><Link href="/login" className="nav-login">Acceso médico</Link></nav>
        </header>
        {children}
        <footer><div><span className="brand footer-brand"><HeartPulse size={18} /> Red de Emergencia</span><p>Información de apoyo en situaciones de emergencia.</p></div><p>Si necesita atención inmediata, comuníquese con los servicios locales.</p></footer>
      </body>
    </html>
  );
}

