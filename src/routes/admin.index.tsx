import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { LogOut, Search, Download, ChevronDown, ChevronUp, Loader2, Inbox } from "lucide-react";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listDiagnostics, type DiagnosticRecord } from "@/lib/diagnostics-store";
import { QUESTIONS } from "@/lib/diagnostic-questions";
import { formatBRL } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/")({
  component: AdminIndexPage,
});

function AdminIndexPage() {
  return (
    <ProtectedRoute>
      <AdminContent />
    </ProtectedRoute>
  );
}

const QUESTION_TEXT: Record<string, string> = Object.fromEntries(
  QUESTIONS.map((q) => [q.id, q.text]),
);
const COLOR_LABEL: Record<string, string> = {
  green: "Verde",
  yellow: "Amarelo",
  red: "Vermelho",
};

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toCSV(rows: DiagnosticRecord[]): string {
  const headers = [
    "Data",
    "Nome",
    "Empresa",
    "E-mail",
    "WhatsApp",
    "Faturamento",
    "Nota",
    "Maturidade",
    "Perda min (mês)",
    "Perda max (mês)",
    "Desafios",
    "Outro desafio",
    "UTM Source",
    "UTM Medium",
    "UTM Campaign",
    "UTM Term",
    "UTM Content",
  ];
  const escape = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = rows.map((r) =>
    [
      formatDateTime(r.created_at),
      r.name,
      r.company,
      r.email,
      r.whatsapp,
      formatBRL(r.revenue_monthly),
      `${r.grade}/10`,
      r.maturity_label,
      String(r.loss_min),
      String(r.loss_max),
      r.challenges.join("; "),
      r.challenges_other,
      r.utm_source,
      r.utm_medium,
      r.utm_campaign,
      r.utm_term,
      r.utm_content,
    ]
      .map(escape)
      .join(","),
  );
  return [headers.map(escape).join(","), ...lines].join("\n");
}

function downloadCSV(rows: DiagnosticRecord[]) {
  const csv = "﻿" + toCSV(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `diagnosticos-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function AdminContent() {
  const { user, signOut } = useAuth();
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["diagnostics"],
    queryFn: listDiagnostics,
  });

  const rows = data?.rows ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.company, r.name, r.email, r.whatsapp].some((v) => v.toLowerCase().includes(q)),
    );
  }, [rows, search]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card/40 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-primary">Painel</p>
            <h1 className="text-xl font-bold">Diagnósticos recebidos</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:block">{user?.email}</span>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut className="mr-2 h-4 w-4" /> Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por empresa, nome, e-mail ou telefone..."
              className="pl-9 h-10"
            />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">
              {filtered.length} {filtered.length === 1 ? "registro" : "registros"}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={filtered.length === 0}
              onClick={() => downloadCSV(filtered)}
            >
              <Download className="mr-2 h-4 w-4" /> Exportar CSV
            </Button>
          </div>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Carregando...
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-[var(--color-critical)] bg-card p-6 text-sm text-[var(--color-critical)]">
            Erro ao carregar diagnósticos. Verifique a configuração do Supabase.
          </div>
        )}

        {!isLoading && !error && filtered.length === 0 && (
          <div className="rounded-2xl border border-border bg-card p-12 text-center">
            <Inbox className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
            <p className="text-lg font-medium">Nenhum diagnóstico ainda</p>
            <p className="text-sm text-muted-foreground mt-1">
              Os diagnósticos preenchidos pelos clientes aparecerão aqui.
            </p>
          </div>
        )}

        <div className="grid gap-3">
          {filtered.map((r) => (
            <LeadCard
              key={r.id}
              record={r}
              open={expanded === r.id}
              onToggle={() => setExpanded(expanded === r.id ? null : r.id)}
            />
          ))}
        </div>
      </main>
    </div>
  );
}

function LeadCard({
  record: r,
  open,
  onToggle,
}: {
  record: DiagnosticRecord;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full text-left p-5 flex items-center justify-between gap-4 hover:bg-accent/30 transition-colors"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h3 className="text-lg font-semibold truncate">{r.company}</h3>
            <span className="text-xs text-muted-foreground">{r.name}</span>
            <span className="shrink-0 inline-flex items-center rounded-full bg-primary/10 text-primary px-2.5 py-0.5 text-xs font-medium">
              Nota {r.grade}/10 · {r.maturity_label}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground mt-1.5">
            <span>{r.email}</span>
            <span>{r.whatsapp}</span>
            <span>{formatBRL(r.revenue_monthly)}/mês</span>
            <span>{formatDateTime(r.created_at)}</span>
            {(r.utm_campaign || r.utm_source || r.utm_content) && (
              <span className="inline-flex items-center rounded-full border border-border px-2 py-0.5 text-xs">
                {[r.utm_source, r.utm_campaign, r.utm_content].filter(Boolean).join(" · ")}
              </span>
            )}
          </div>
        </div>
        {open ? (
          <ChevronUp className="h-5 w-5 text-muted-foreground shrink-0" />
        ) : (
          <ChevronDown className="h-5 w-5 text-muted-foreground shrink-0" />
        )}
      </button>

      {open && (
        <div className="border-t border-border p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <Info
              label="Perda estimada (mês)"
              value={`${formatBRL(r.loss_min)} — ${formatBRL(r.loss_max)}`}
            />
            <Info
              label="Perda estimada (ano)"
              value={`${formatBRL(r.loss_min * 12)} — ${formatBRL(r.loss_max * 12)}`}
            />
            <Info label="Faturamento usado" value={`${formatBRL(r.revenue_monthly)}/mês`} />
          </div>

          {(r.utm_source || r.utm_medium || r.utm_campaign || r.utm_term || r.utm_content) && (
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Origem (UTM)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                {r.utm_source && <Info label="Source" value={r.utm_source} />}
                {r.utm_medium && <Info label="Medium" value={r.utm_medium} />}
                {r.utm_campaign && <Info label="Campaign" value={r.utm_campaign} />}
                {r.utm_term && <Info label="Term" value={r.utm_term} />}
                {r.utm_content && <Info label="Content" value={r.utm_content} />}
              </div>
            </div>
          )}

          {(r.challenges.length > 0 || r.challenges_other) && (
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Desafios
              </p>
              <div className="flex flex-wrap gap-2">
                {r.challenges.map((c) => (
                  <span key={c} className="rounded-full border border-border px-3 py-1 text-xs">
                    {c}
                  </span>
                ))}
              </div>
              {r.challenges_other && (
                <p className="text-sm mt-2 text-muted-foreground">“{r.challenges_other}”</p>
              )}
            </div>
          )}

          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Respostas</p>
            <div className="space-y-1.5">
              {Object.entries(r.answers).map(([qid, color]) => (
                <div key={qid} className="flex items-start gap-2 text-sm">
                  <span
                    className={cn(
                      "mt-1.5 h-2 w-2 rounded-full shrink-0",
                      color === "green" && "bg-[var(--color-success)]",
                      color === "yellow" && "bg-[var(--color-warning)]",
                      color === "red" && "bg-[var(--color-critical)]",
                    )}
                  />
                  <span className="flex-1">{QUESTION_TEXT[qid] ?? qid}</span>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {color ? COLOR_LABEL[color] : "—"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-background/50 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-semibold mt-0.5">{value}</p>
    </div>
  );
}
