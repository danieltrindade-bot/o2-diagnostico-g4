import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Loader2,
} from "lucide-react";
import { useDiagnostic, type TrafficLight } from "@/context/DiagnosticContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { CurrencyInput } from "@/components/ui/currency-input";
import { SCORE_MAP, QUESTIONS as FALLBACK_QUESTIONS, type OptionKey } from "@/lib/diagnostic-questions";
import { useDiagnosticConfig, type DiagnosticQuestion } from "@/hooks/use-pricing";
import { CalcLoadingSkeleton } from "@/components/calc-ui";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/diagnostico")({
  component: DiagnosticoPage,
});

function DiagnosticoPage() {
  const { state } = useDiagnostic();
  return (
    <div className="min-h-screen bg-background text-foreground px-4 py-10">
      <div className="mx-auto max-w-3xl">
        {state.currentScreen === 1 && <Screen1 />}
        {state.currentScreen === 2 && <Screen2 />}
      </div>
    </div>
  );
}

function ScreenHeader({ title, step }: { title: string; step: number }) {
  return (
    <div className="mb-8">
      <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground mb-4">
        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
        Etapa {step} de 2
      </div>
      <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{title}</h1>
    </div>
  );
}

// ─── Validação ──────────────────────────────────────────────────────────────
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

function phoneDigits(value: string): string {
  return value.replace(/\D/g, "").slice(0, 11);
}

function formatPhone(value: string): string {
  const d = phoneDigits(value);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function isValidBRMobile(value: string): boolean {
  const d = phoneDigits(value);
  return d.length === 11 && d[2] === "9";
}

// ─── Tela 1: captação ────────────────────────────────────────────────────────
const CHALLENGE_OPTIONS = [
  "Fluxo de caixa",
  "Lucratividade",
  "Equipe júnior / falta braço",
  "Confiança nos dados",
  "Tudo em planilha / manual",
  "Conciliação bancária",
  "Falta de previsibilidade",
] as const;

function Screen1() {
  const { state, setState, goTo } = useDiagnostic();
  const [attempted, setAttempted] = useState(false);

  const errors = {
    name: !state.name.trim(),
    company: !state.company.trim(),
    revenue: state.monthlyRevenue <= 0,
    email: !isValidEmail(state.email),
    whatsapp: !isValidBRMobile(state.whatsapp),
    challenges: state.challenges.length === 0 && !state.challengesOther.trim(),
  };
  const hasError = Object.values(errors).some(Boolean);

  const handleNext = () => {
    setAttempted(true);
    if (hasError) return;
    goTo(2);
  };

  const toggleChallenge = (option: string) => {
    setState({
      challenges: state.challenges.includes(option)
        ? state.challenges.filter((s) => s !== option)
        : [...state.challenges, option],
    });
  };

  return (
    <div className="mx-auto max-w-xl">
      <ScreenHeader title="Vamos começar" step={1} />
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-6">
        <Field label="Seu nome" error={attempted && errors.name}>
          <Input
            value={state.name}
            onChange={(e) => setState({ name: e.target.value })}
            placeholder="Ex: João Silva"
            className={cn("h-10", attempted && errors.name && "border-destructive")}
          />
        </Field>

        <Field label="Empresa" error={attempted && errors.company}>
          <Input
            value={state.company}
            onChange={(e) => setState({ company: e.target.value })}
            placeholder="Ex: Acme Ltda."
            className={cn("h-10", attempted && errors.company && "border-destructive")}
          />
        </Field>

        <Field
          label="Faturamento médio mensal"
          error={attempted && errors.revenue}
          errorText="Informe o faturamento mensal"
        >
          <CurrencyInput
            value={state.monthlyRevenue}
            onValueChange={(v) => setState({ monthlyRevenue: v })}
            className={cn(attempted && errors.revenue && "border-destructive")}
          />
        </Field>

        <Field label="E-mail" error={attempted && errors.email} errorText="Informe um e-mail válido">
          <Input
            type="email"
            inputMode="email"
            value={state.email}
            onChange={(e) => setState({ email: e.target.value })}
            placeholder="voce@empresa.com.br"
            className={cn("h-10", attempted && errors.email && "border-destructive")}
          />
        </Field>

        <Field
          label="Celular (WhatsApp)"
          error={attempted && errors.whatsapp}
          errorText="Informe um celular válido com DDD"
        >
          <Input
            type="tel"
            inputMode="tel"
            value={state.whatsapp}
            onChange={(e) => setState({ whatsapp: formatPhone(e.target.value) })}
            placeholder="(11) 99999-9999"
            className={cn("h-10", attempted && errors.whatsapp && "border-destructive")}
          />
        </Field>

        <div className="space-y-3">
          <label className="text-sm font-medium">
            Quais os principais desafios hoje?
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CHALLENGE_OPTIONS.map((option) => {
              const active = state.challenges.includes(option);
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => toggleChallenge(option)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors",
                    active
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-primary/40",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                      active ? "border-primary bg-primary" : "border-muted-foreground/40",
                    )}
                  >
                    {active && <CheckCircle2 className="h-3.5 w-3.5 text-primary-foreground" />}
                  </span>
                  {option}
                </button>
              );
            })}
          </div>
          <Textarea
            value={state.challengesOther}
            onChange={(e) => setState({ challengesOther: e.target.value })}
            placeholder="Outro desafio? Conte aqui..."
            rows={2}
          />
          {attempted && errors.challenges && (
            <p className="text-xs text-destructive">
              Selecione ao menos um desafio ou descreva acima
            </p>
          )}
        </div>

        <div className="pt-2 flex justify-end">
          <Button
            onClick={handleNext}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            Próximo <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  error,
  errorText = "Campo obrigatório",
  children,
}: {
  label: string;
  error?: boolean;
  errorText?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">{label}</label>
      {children}
      {error && <p className="text-xs text-destructive">{errorText}</p>}
    </div>
  );
}

// ─── Tela 2: perguntas semáforo ───────────────────────────────────────────────
const OPTION_META: Record<
  OptionKey,
  { borderClass: string; bgSelected: string; borderSelected: string; Icon: typeof CheckCircle2; iconClass: string }
> = {
  green: {
    borderClass: "border-l-[var(--color-success)]",
    bgSelected: "bg-[color-mix(in_oklab,var(--color-success)_18%,transparent)]",
    borderSelected: "border-[var(--color-success)]",
    Icon: CheckCircle2,
    iconClass: "text-[var(--color-success)]",
  },
  yellow: {
    borderClass: "border-l-[var(--color-warning)]",
    bgSelected: "bg-[color-mix(in_oklab,var(--color-warning)_18%,transparent)]",
    borderSelected: "border-[var(--color-warning)]",
    Icon: AlertTriangle,
    iconClass: "text-[var(--color-warning)]",
  },
  red: {
    borderClass: "border-l-[var(--color-critical)]",
    bgSelected: "bg-[color-mix(in_oklab,var(--color-critical)_18%,transparent)]",
    borderSelected: "border-[var(--color-critical)]",
    Icon: XCircle,
    iconClass: "text-[var(--color-critical)]",
  },
};

interface UIQuestion {
  id: string;
  category: string;
  text: string;
  options: { key: OptionKey; label: string }[];
}

const DISPLAY_GROUPS: Record<string, string> = {
  "commercial:q1": "faturamento",
  "commercial:q2": "faturamento",
  "commercial:q5": "faturamento",
  "financial:q1": "contas_receber",
  "financial:q2": "contas_receber",
  "commercial:q3": "contas_receber",
  "commercial:q4": "contas_receber",
  "financial:q3": "compras",
  "financial:q4": "contas_pagar",
  "financial:q5": "conciliacao",
};

const DISPLAY_ORDER = [
  "commercial:q1", "commercial:q2", "commercial:q5",
  "financial:q1", "financial:q2", "commercial:q3", "commercial:q4",
  "financial:q3",
  "financial:q4",
  "financial:q5",
];

const GROUP_ORDER = ["faturamento", "contas_receber", "compras", "contas_pagar", "conciliacao"];

const CATEGORY_LABELS: Record<string, string> = {
  faturamento: "Faturamento",
  contas_receber: "Contas a Receber",
  compras: "Compras",
  contas_pagar: "Contas a Pagar",
  conciliacao: "Conciliação",
};

function toUIQuestion(q: DiagnosticQuestion): UIQuestion {
  const id = `${q.dimension}:${q.question_key}`;
  return {
    id,
    category: DISPLAY_GROUPS[id] ?? q.dimension,
    text: q.question_text,
    options: [
      { key: "green", label: q.option_green },
      { key: "yellow", label: q.option_yellow },
      { key: "red", label: q.option_red },
    ],
  };
}

function Screen2() {
  const { state, setState, goTo, submitDiagnostic } = useDiagnostic();
  const navigate = useNavigate();
  const { data, isLoading, error } = useDiagnosticConfig();
  const [submitting, setSubmitting] = useState(false);

  const fallbackUI: UIQuestion[] = useMemo(
    () =>
      FALLBACK_QUESTIONS.map((q) => ({
        id: q.id,
        category: DISPLAY_GROUPS[q.id] ?? q.category,
        text: q.text,
        options: q.options.map((o) => ({ key: o.key, label: o.label })),
      })),
    [],
  );

  const questions: UIQuestion[] = useMemo(() => {
    const fromDb = (data?.questions ?? []).map(toUIQuestion);
    const list = fromDb.length > 0 ? fromDb : fallbackUI;
    return [...list].sort((a, b) => {
      const ia = DISPLAY_ORDER.indexOf(a.id);
      const ib = DISPLAY_ORDER.indexOf(b.id);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
  }, [data, fallbackUI]);

  const groupedQuestions = useMemo(() => {
    const groups: Record<string, UIQuestion[]> = {};
    for (const q of questions) {
      (groups[q.category] ??= []).push(q);
    }
    const ordered: Record<string, UIQuestion[]> = {};
    for (const g of GROUP_ORDER) {
      if (groups[g]) ordered[g] = groups[g];
    }
    for (const [k, v] of Object.entries(groups)) {
      if (!ordered[k]) ordered[k] = v;
    }
    return ordered;
  }, [questions]);

  const answeredCount = useMemo(
    () => questions.filter((q) => state.answers[q.id]).length,
    [state.answers, questions],
  );
  const total = questions.length;
  const allAnswered = total > 0 && answeredCount === total;
  const progressPct = total > 0 ? (answeredCount / total) * 100 : 0;

  const handleSelect = (questionId: string, key: TrafficLight) => {
    setState({ answers: { ...state.answers, [questionId]: key } });
  };

  const handleFinish = async () => {
    const overallScore = questions.reduce((sum, q) => {
      const ans = state.answers[q.id];
      return sum + (ans ? SCORE_MAP[ans as OptionKey] : 0);
    }, 0);
    setState({ overallScore });
    setSubmitting(true);
    const { error: err } = await submitDiagnostic();
    setSubmitting(false);
    if (err) {
      toast.error("Não foi possível salvar agora, mas você verá seu resultado.");
    }
    navigate({ to: "/resultados" });
  };

  const showLoading = isLoading && !error;

  return (
    <div>
      <ScreenHeader title="Diagnóstico Financeiro" step={2} />

      {showLoading && <CalcLoadingSkeleton />}

      {!showLoading && (
        <>
          <div className="sticky top-0 z-10 -mx-4 px-4 py-4 bg-background/90 backdrop-blur border-b border-border mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Progresso</span>
              <span className="text-sm font-medium">{answeredCount} de {total}</span>
            </div>
            <Progress value={progressPct} />
          </div>

          <div className="space-y-6">
            {Object.entries(groupedQuestions).map(([category, catQuestions]) => (
              <div key={category}>
                <h3 className="text-lg font-semibold text-primary mb-3 mt-6 first:mt-0">
                  {CATEGORY_LABELS[category] ?? category}
                </h3>
                <div className="space-y-6">
                  {catQuestions.map((q) => {
                    const globalIdx = questions.indexOf(q);
                    return (
                      <div key={q.id} className="rounded-2xl border border-border bg-card p-6">
                        <div className="flex items-start gap-3 mb-5">
                          <span className="text-xs font-semibold text-muted-foreground mt-1">
                            {String(globalIdx + 1).padStart(2, "0")}
                          </span>
                          <h3 className="text-base md:text-lg font-medium leading-snug">{q.text}</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          {q.options.map((opt) => {
                            const meta = OPTION_META[opt.key];
                            const selected = state.answers[q.id] === opt.key;
                            const Icon = meta.Icon;
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                onClick={() => handleSelect(q.id, opt.key)}
                                className={cn(
                                  "text-left rounded-xl border bg-[#111111] border-border border-l-4 p-4 transition-all hover:border-l-[5px]",
                                  meta.borderClass,
                                  selected && cn("border", meta.borderSelected, meta.bgSelected),
                                )}
                              >
                                <Icon className={cn("h-5 w-5 mb-2", meta.iconClass)} />
                                <span className="text-sm">{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="mt-8 flex justify-between">
        <Button variant="outline" onClick={() => goTo(1)} disabled={submitting}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
        </Button>
        <Button
          disabled={!allAnswered || submitting}
          onClick={handleFinish}
          className="bg-primary text-primary-foreground hover:bg-primary/90"
        >
          {submitting ? (
            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando...</>
          ) : (
            <>Ver Resultados <ArrowRight className="ml-2 h-4 w-4" /></>
          )}
        </Button>
      </div>
    </div>
  );
}
