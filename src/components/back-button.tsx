"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export function BackButton({ fallback = "/" }: { fallback?: string }) {
  const router = useRouter();

  function goBack() {
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.push(fallback);
  }

  return <button type="button" className="back-button" onClick={goBack} aria-label="Volver a la página anterior">
    <ArrowLeft size={17} /> Volver
  </button>;
}
