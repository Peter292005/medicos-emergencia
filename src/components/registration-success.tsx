"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function RegistrationSuccess() {
  const router = useRouter();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setVisible(false);
      router.replace("/", { scroll: false });
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [router]);

  if (!visible) return null;
  return <div className="home-success" role="status">Paciente registrado correctamente.</div>;
}
