"use client";
import { useActionState } from "react";
import { LogIn } from "lucide-react";
import { loginAction } from "@/app/actions/auth";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, null);
  return <form action={action}>
    {state?.error && <div className="error-box" role="alert">{state.error}</div>}
    <div className="field"><label htmlFor="email">Correo electrónico</label><input id="email" name="email" type="email" autoComplete="email" required placeholder="medico@hospital.org" /></div>
    <div className="field" style={{marginTop:16}}><label htmlFor="password">Contraseña</label><input id="password" name="password" type="password" autoComplete="current-password" required minLength={8} /></div>
    <button className="button primary" disabled={pending}>{pending ? "Ingresando…" : <><LogIn size={18}/> Iniciar sesión</>}</button>
  </form>;
}

