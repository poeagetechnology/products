import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary/12 text-primary",
        secondary: "border-transparent bg-secondary/15 text-[#4d5d2f] dark:text-[#b2d17a]",
        outline: "border-border text-foreground bg-card",
        success: "border-transparent bg-[#15803D]/12 text-[#15803D] dark:text-[#4ADE80]",
        warning: "border-transparent bg-[#D97706]/12 text-[#B45309] dark:text-[#FBBF24]",
        danger: "border-transparent bg-[#DC2626]/12 text-[#DC2626] dark:text-[#F87171]",
        info: "border-transparent bg-[#2563EB]/12 text-[#2563EB] dark:text-[#60A5FA]",
        preparing: "border-transparent bg-[#7C3AED]/12 text-[#7C3AED] dark:text-[#A78BFA]",
        muted: "border-transparent bg-muted text-muted-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
