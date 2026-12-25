import { BRAND } from "@/config/brand";
import { cn } from "@/lib/utils";

interface DeveloperCreditProps {
  className?: string;
  compact?: boolean;
}

export function DeveloperCredit({ className, compact = false }: DeveloperCreditProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 text-xs text-muted-foreground select-none",
        compact && "text-[11px]",
        className
      )}
    >
      <span>Crafted By</span>
      <a
        href={BRAND.developerWebsite}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold hover:opacity-90 transition-opacity focus:outline-none focus-visible:underline"
        style={{
          backgroundImage: BRAND.developerCreditGradient,
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
        }}
      >
        {BRAND.developerName}
      </a>
    </div>
  );
}
