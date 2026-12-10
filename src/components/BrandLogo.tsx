import logo from "@/assets/grimorio-logo.png.asset.json";
import { cn } from "@/lib/utils";

/** Official Grimório mark (transparent PNG, 1102x1428 — never stretched). */
export function BrandLogo({ className, withName = true, nameClassName }: { className?: string; withName?: boolean; nameClassName?: string }) {
  return (
    <>
      <img src={logo.url} alt={withName ? "" : "Grimório RPG"} width={1102} height={1428} className={cn("h-8 w-auto shrink-0 object-contain", className)} />
      {withName && <span className={cn("truncate font-display font-bold tracking-tight text-foreground", nameClassName)}>Grimório <span className="text-primary">RPG</span></span>}
    </>
  );
}
