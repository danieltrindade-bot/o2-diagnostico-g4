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
}

export type NewDiagnostic = Omit<DiagnosticRecord, "id" | "created_at">;

export async function insertDiagnostic(
  record: NewDiagnostic,
): Promise<{ id: string | null; error: string | null }> {
  const { data, error } = await supabase
    .from("diagnostics")
    .insert(record)
    .select("id")
    .single();
  if (error) return { id: null, error: error.message };
  return { id: data?.id ?? null, error: null };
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
