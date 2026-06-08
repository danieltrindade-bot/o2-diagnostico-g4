import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { insertDiagnostic } from "@/lib/diagnostics-store";
import { calcGrade, getMaturity, buildCostRows } from "@/lib/results-logic";

export type TrafficLight = "green" | "yellow" | "red" | null;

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
});

function isValid(s: unknown): s is DiagnosticState {
  if (!s || typeof s !== "object") return false;
  const o = s as Record<string, unknown>;
  return (
    typeof o.name === "string" &&
    typeof o.company === "string" &&
    typeof o.email === "string" &&
    typeof o.whatsapp === "string" &&
    typeof o.answers === "object" && o.answers !== null &&
    (o.currentScreen === 1 || o.currentScreen === 2)
  );
}

interface Ctx {
  state: DiagnosticState;
  setState: (partial: Partial<DiagnosticState>) => void;
  goTo: (screen: 1 | 2) => void;
  reset: () => void;
  submitDiagnostic: () => Promise<{ id: string | null; error: string | null }>;
}

const DiagnosticContext = createContext<Ctx | null>(null);

export function DiagnosticProvider({ children }: { children: ReactNode }) {
  const [state, setStateRaw] = useState<DiagnosticState>(initialState);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (isValid(parsed)) {
        setStateRaw({ ...initialState(), ...parsed });
      } else {
        sessionStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      sessionStorage.removeItem(STORAGE_KEY);
    }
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

    const { id, error } = await insertDiagnostic({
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
    });

    if (id) setStateRaw((prev) => ({ ...prev, submittedId: id }));
    return { id, error };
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
