import { supabase } from "./supabase";
import type { TrafficLight } from "@/context/DiagnosticContext";

/** Linha persistida no Supabase (tabela `diagnostics`). */
export interface DiagnosticRecord {
  id: string;
  created_at: string;
  name: string;
  company: string;
  email: string;
  whatsapp: string;
  /** Faturamento mensal informado pelo cliente (em reais). */
  revenue_monthly: number;
  challenges: string[];
  challenges_other: string;
  answers: Record<string, TrafficLight>;
  overall_score: number;
  grade: number;
  maturity_label: string;
  loss_min: number;
  loss_max: number;
  /** Parâmetros de campanha (UTM) capturados na primeira visita. */
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term: string;
  utm_content: string;
}

export type NewDiagnostic = Omit<DiagnosticRecord, "id" | "created_at">;

export async function insertDiagnostic(record: NewDiagnostic): Promise<{ error: string | null }> {
  // Sem .select(): o insert público não pede o registro de volta, pois o
  // `anon` não tem (e não deve ter) permissão de leitura na tabela.
  const { error } = await supabase.from("diagnostics").insert(record);
  return { error: error?.message ?? null };
}

export async function listDiagnostics(): Promise<{
  rows: DiagnosticRecord[];
  error: string | null;
}> {
  const { data, error } = await supabase
    .from("diagnostics")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) return { rows: [], error: error.message };
  return { rows: (data ?? []) as DiagnosticRecord[], error: null };
}
