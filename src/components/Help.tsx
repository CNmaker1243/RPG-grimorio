import type { ReactNode } from "react";

/** On-demand explanation; native details keeps it closed and out of the way by default. */
export function HowItWorks({ title = "Como funciona", children }: { title?: string; children: ReactNode }) {
  return (
    <details className="group text-sm">
      <summary className="cursor-pointer select-none font-medium text-primary hover:underline">
        {title}
      </summary>
      <div className="mt-2 space-y-2 border-l-2 border-secondary pl-3 text-muted-foreground">{children}</div>
    </details>
  );
}
