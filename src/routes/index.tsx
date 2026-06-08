import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  component: LandingPage,
});

function LandingPage() {
  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-background text-foreground flex flex-col">
      {/* ── Logos: G4 + O2 sobre faixa clara ── */}
      <section className="bg-white">
        <div className="mx-auto max-w-4xl px-6 py-5 sm:py-6 flex items-center justify-center gap-6 sm:gap-10">
          <img src="/logo-g4.svg" alt="G4" className="h-8 sm:h-11 w-auto" />
          <span className="h-9 sm:h-11 w-px bg-neutral-300" aria-hidden />
          <img src="/logo-o2-black.png" alt="O2 Inc" className="h-8 sm:h-11 w-auto" />
        </div>
      </section>

      {/* ── Headline + parceria + CTA ── */}
      <section className="relative flex-1 flex items-center justify-center px-6 py-8 overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-40"
          style={{
            background:
              "radial-gradient(600px circle at 50% 30%, rgba(0,232,95,0.12), transparent 60%)",
          }}
        />
        <div className="relative max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground mb-5">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            Diagnóstico financeiro gratuito
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-[1.12]">
            Descubra em poucos minutos os gargalos que estão drenando{" "}
            <span className="text-primary">o lucro e o caixa</span> da sua empresa.
          </h1>

          <p className="mt-5 text-sm sm:text-base leading-relaxed text-muted-foreground max-w-2xl mx-auto">
            A O2 Inc vem há 9 anos ajudando empresários a tomarem decisões mais
            estratégicas, unindo especialistas financeiros, metodologia
            proprietária e plataforma de inteligência. Agora em parceria com o
            G4, estamos possibilitando que ainda mais empresas entendam o que
            está acontecendo no seu financeiro e possam corrigir para gerar mais{" "}
            <span className="font-semibold text-foreground">LUCRO E CAIXA</span>.
          </p>

          <div className="mt-8">
            <Link to="/diagnostico">
              <Button size="lg" className="rounded-md text-base px-8 h-12">
                Faça seu diagnóstico agora <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-border py-4 px-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} O2 Inc · G4. Todos os direitos reservados.
      </footer>
    </div>
  );
}
