import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { insertDiagnostic } from "@/lib/diagnostics-store";
import { calcGrade, getMaturity, buildCostRows } from "@/lib/results-logic";

export type TrafficLight = "green" | "yellow" | "red" | null;

/** Parâmetros de campanha (UTM) capturados da URL na primeira visita. */
export interface UtmParams {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term: string;
  utm_content: string;
}

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

const emptyUtm = (): UtmParams => ({
  utm_source: "",
  utm_medium: "",
  utm_campaign: "",
  utm_term: "",
  utm_content: "",
});

/**
 * Lê os parâmetros UTM da URL atual. Retorna `null` se nenhum estiver presente,
 * para não sobrescrever uma captura anterior (modelo "first-touch").
 */
function readUtmFromUrl(): UtmParams | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const utm = emptyUtm();
  let found = false;
  for (const key of UTM_KEYS) {
    const value = params.get(key);
    if (value) {
      utm[key] = value.trim().slice(0, 255);
      found = true;
    }
  }
  return found ? utm : null;
}

export interface DiagnosticState {
  name: string;
  company: string;
  email: string;
  whatsapp: string;
  monthlyRevenue: number;
  challenges: string[];
  challengesOther: string;
  answers: Record<string, TrafficLight>;
  overallScore: number;
  currentScreen: 1 | 2;
  submittedId: string | null;
  /** UTM capturada na primeira visita (first-touch). */
  utm: UtmParams;
}

const STORAGE_KEY = "o2g4-diagnostic-state";

const initialState = (): DiagnosticState => ({
  name: "",
  company: "",
  email: "",
  whatsapp: "",
  monthlyRevenue: 0,
  challenges: [],
  challengesOther: "",
  answers: {},
  overallScore: 0,
  currentScreen: 1,
  submittedId: null,
  utm: emptyUtm(),
});

function isValid(s: unknown): s is DiagnosticState {
  if (!s || typeof s !== "object") return false;
  const o = s as Record<string, unknown>;
  return (
    typeof o.name === "string" &&
    typeof o.company === "string" &&
    typeof o.email === "string" &&
    typeof o.whatsapp === "string" &&
    typeof o.answers === "object" &&
    o.answers !== null &&
    (o.currentScreen === 1 || o.currentScreen === 2)
  );
}

interface Ctx {
  state: DiagnosticState;
  setState: (partial: Partial<DiagnosticState>) => void;
  goTo: (screen: 1 | 2) => void;
  reset: () => void;
  submitDiagnostic: () => Promise<{ error: string | null }>;
}

const DiagnosticContext = createContext<Ctx | null>(null);

export function DiagnosticProvider({ children }: { children: ReactNode }) {
  const [state, setStateRaw] = useState<DiagnosticState>(initialState);

  useEffect(() => {
    // Restaura o estado salvo (se houver) e captura a UTM da URL na primeira
    // visita. O modelo é "first-touch": a UTM só é definida se ainda não houver
    // uma capturada, preservando a origem original durante todo o funil.
    const urlUtm = readUtmFromUrl();
    let restored: DiagnosticState | null = null;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isValid(parsed)) {
          restored = { ...initialState(), ...parsed };
        } else {
          sessionStorage.removeItem(STORAGE_KEY);
        }
      }
    } catch {
      sessionStorage.removeItem(STORAGE_KEY);
    }

    setStateRaw((prev) => {
      const base = restored ?? prev;
      const hasStoredUtm = UTM_KEYS.some((k) => base.utm[k]);
      const utm = urlUtm && !hasStoredUtm ? urlUtm : base.utm;
      return { ...base, utm };
    });
  }, []);

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const setState = (partial: Partial<DiagnosticState>) =>
    setStateRaw((prev) => ({ ...prev, ...partial }));

  const goTo = (screen: 1 | 2) => setStateRaw((prev) => ({ ...prev, currentScreen: screen }));

  const reset = () => {
    const fresh = initialState();
    setStateRaw(fresh);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  };

  const submitDiagnostic = useCallback(async () => {
    const monthly = state.monthlyRevenue;
    const grade = calcGrade(state.overallScore);
    const maturity = getMaturity(state.overallScore);
    const costRows = buildCostRows(state.answers, monthly);
    const lossMin = costRows.reduce((s, r) => s + r.min, 0);
    const lossMax = costRows.reduce((s, r) => s + r.max, 0);

    const { error } = await insertDiagnostic({
      name: state.name.trim(),
      company: state.company.trim(),
      email: state.email.trim(),
      whatsapp: state.whatsapp.trim(),
      revenue_monthly: monthly,
      challenges: state.challenges,
      challenges_other: state.challengesOther.trim(),
      answers: state.answers,
      overall_score: state.overallScore,
      grade,
      maturity_label: maturity.label,
      loss_min: lossMin,
      loss_max: lossMax,
      utm_source: state.utm.utm_source,
      utm_medium: state.utm.utm_medium,
      utm_campaign: state.utm.utm_campaign,
      utm_term: state.utm.utm_term,
      utm_content: state.utm.utm_content,
    });

    if (!error) setStateRaw((prev) => ({ ...prev, submittedId: "ok" }));
    return { error };
  }, [state]);

  return (
    <DiagnosticContext.Provider value={{ state, setState, goTo, reset, submitDiagnostic }}>
      {children}
    </DiagnosticContext.Provider>
  );
}

export function useDiagnostic() {
  const ctx = useContext(DiagnosticContext);
  if (!ctx) throw new Error("useDiagnostic must be used within DiagnosticProvider");
  return ctx;
}
