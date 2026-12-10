import type { ReactNode } from "react";
import { AlertCircle, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function LoadingState({ label = "Carregando…" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-3 py-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-20 w-full" />
    </div>
  );
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 border-y border-border py-6">
      <ScrollText className="mt-1 size-5 shrink-0 text-muted-foreground" />
      <div className="min-w-0 space-y-2">
        <p className="font-medium">{title}</p>
        {children && <p className="text-sm text-muted-foreground">{children}</p>}
        {action}
      </div>
    </div>
  );
}

export function ErrorState({ message, retry }: { message: string; retry?: () => unknown }) {
  return (
    <div role="alert" className="flex items-start gap-3 py-4">
      <AlertCircle className="size-5 shrink-0 text-destructive" />
      <div className="min-w-0 space-y-3">
        <p>{message}</p>
        {retry && (
          <Button
            variant="secondary"
            onClick={() => {
              void retry();
            }}
          >
            Tentar novamente
          </Button>
        )}
      </div>
    </div>
  );
}
