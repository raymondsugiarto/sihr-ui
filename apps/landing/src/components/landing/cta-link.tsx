import type * as React from "react";
import { buttonVariants } from "@hr/ui/components/button";
import { cn } from "@hr/ui/lib/utils";

interface CtaLinkProps extends React.ComponentProps<"a"> {
  variant?: "default" | "outline" | "secondary" | "ghost";
  /** "lg" is the 48px hero/pricing size; "md" the 44px header size. */
  size?: "md" | "lg";
}

/** Anchor styled as a button. Keeps a ≥44px touch target. */
export function CtaLink({ variant = "default", size = "md", className, ...props }: CtaLinkProps) {
  return (
    <a
      className={cn(
        buttonVariants({ variant }),
        size === "lg" ? "text-body-lg h-12 px-5" : "h-11 px-4",
        className,
      )}
      {...props}
    />
  );
}
