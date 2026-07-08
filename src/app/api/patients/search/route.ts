import { NextRequest, NextResponse } from "next/server";
import { PAGE_SIZE } from "@/lib/constants";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { searchSchema } from "@/lib/validation";

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

function isRateLimited(ip: string) {
  const now = Date.now(); const current = buckets.get(ip);
  if (!current || current.resetAt < now) { buckets.set(ip, { count: 1, resetAt: now + 60_000 }); return false; }
  current.count += 1; return current.count > 30;
}

export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (isRateLimited(ip)) return NextResponse.json({ error: "Demasiadas consultas. Intente nuevamente en un minuto." }, { status: 429 });
  if (!isSupabaseConfigured()) return NextResponse.json({ data: [], count: 0, configured: false });
  const raw = Object.fromEntries(request.nextUrl.searchParams);
  const parsed = searchSchema.safeParse({ ...raw, edad: raw.edad || undefined, fecha: raw.fecha || undefined });
  if (!parsed.success) return NextResponse.json({ error: "Filtros inválidos" }, { status: 400 });
  const { q, sexo, edad, fecha, estado, page } = parsed.data;
  try {
    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase.rpc("search_public_patients", {
      p_q: q || null,
      p_sexo: sexo || null,
      p_edad: edad ?? null,
      p_fecha: fecha || null,
      p_estado: estado || null,
      p_page: page,
      p_page_size: PAGE_SIZE,
    });
    if (error) throw error;
    const rows = data ?? [];
    const count = Number(rows[0]?.total_count ?? 0);
    const fuzzy = Boolean(rows[0]?.is_fuzzy);
    const patients = rows.map((row: Record<string, unknown>) => {
      const patient = { ...row };
      delete patient.total_count;
      delete patient.is_fuzzy;
      return patient;
    });
    return NextResponse.json({ data: patients, count, fuzzy, page, pageSize: PAGE_SIZE, configured: true }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return NextResponse.json({ error: "No fue posible consultar los pacientes" }, { status: 503 }); }
}
