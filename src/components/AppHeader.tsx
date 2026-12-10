import { BrandLogo } from "@/components/BrandLogo";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export function AppHeader() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  return (
    <>
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:p-3 focus:text-primary-foreground"
      >
        Pular para o conteúdo
      </a>
      <header className="sticky top-0 z-20 border-b border-border bg-background">
        <div className="mx-auto grid grid-cols-[minmax(0,1fr)_auto] max-w-6xl items-center gap-2 px-4 py-3">
          <Link
            to="/painel"
            className="flex min-w-0 items-center gap-2 text-2xl font-bold text-primary"
          >
            <BrandLogo className="h-9" nameClassName="text-xl sm:text-2xl" />
          </Link>
          <nav
            aria-label="Navegação principal"
            className="flex items-center gap-1 font-[family-name:var(--cx-mono)] text-[0.65rem] uppercase tracking-[0.06em] sm:text-xs sm:tracking-[0.1em]"
          >
            <Link
              to="/painel"
              className="rounded-[4px] px-1.5 py-3 sm:px-3 hover:bg-secondary"
              activeProps={{ className: "text-primary" }}
            >
              Campanhas
            </Link>
            <Link
              to="/fichas"
              className="rounded-[4px] px-1.5 py-3 sm:px-3 hover:bg-secondary"
              activeProps={{ className: "text-primary" }}
            >
              Fichas
            </Link>
            <Button variant="ghost" size="sm" onClick={signOut} aria-label="Sair" title="Sair">
              <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Sair</span>
            </Button>
          </nav>
        </div>
      </header>
    </>
  );
}
