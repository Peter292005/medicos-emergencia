import Link from "next/link";
import { Download, LogOut, Shield, Upload, UserPlus } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import type { Role } from "@/lib/types";

export function MedicalNav({ role }: { role: Role }) {
  return <div className="admin-nav">
    <Link href="/medico">Pacientes</Link>
    {role === "admin" && <><Link href="/admin/importar"><Upload size={14}/> Importar CSV</Link><Link href="/admin/usuarios"><UserPlus size={14}/> Usuarios</Link><a href="/plantilla-pacientes.csv" download><Download size={14}/> Plantilla CSV</a><span className="status"><Shield size={13}/> Administrador</span></>}
    <form action={logoutAction} style={{marginLeft:"auto"}}><button className="button small secondary"><LogOut size={15}/> Salir</button></form>
  </div>;
}

