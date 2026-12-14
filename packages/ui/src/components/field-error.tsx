import * as React from "react";
import { cn } from "@hr/ui/lib/utils";

interface FieldErrorProps extends React.ComponentProps<"p"> {
  children?: React.ReactNode;
}

/** Inline field or form error. Renders nothing when there is no message. */
export function FieldError({ children, className, ...props }: FieldErrorProps) {
  if (children === null || children === undefined || children === "" || children === false) {
    return null;
  }
  return (
    <p className={cn("text-small text-danger", className)} {...props}>
      {children}
    </p>
  );
}
