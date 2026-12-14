"use client";

import * as React from "react";
import { AlertTriangleIcon, InboxIcon, LockIcon, RotateCwIcon } from "lucide-react";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { Skeleton } from "@hr/ui/components/skeleton";
import { cn } from "@hr/ui/lib/utils";

export function LoadingState({ rows = 5, className }: { rows?: number; className?: string }) {
  const t = useT();
  return (
    <div className={cn("space-y-2", className)} aria-busy="true" aria-live="polite">
      <span className="sr-only">{t("common.loading")}</span>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}

interface MessageStateProps {
  title?: React.ReactNode;
  message?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

function MessageState({
  icon,
  title,
  message,
  action,
  className,
  role,
}: MessageStateProps & { icon: React.ReactNode; role?: string }) {
  return (
    <div
      role={role}
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-10 text-center",
        className,
      )}
    >
      <span className="text-text-muted">{icon}</span>
      {title ? <p className="text-body-lg font-medium">{title}</p> : null}
      {message ? <p className="text-body text-text-muted max-w-md">{message}</p> : null}
      {action ? <div className="pt-2">{action}</div> : null}
    </div>
  );
}

export function EmptyState(props: MessageStateProps) {
  const t = useT();
  return (
    <MessageState
      icon={<InboxIcon aria-hidden className="size-8" />}
      title={props.title ?? t("common.empty")}
      {...props}
    />
  );
}

export function ErrorState({ onRetry, ...props }: MessageStateProps & { onRetry?: () => void }) {
  const t = useT();
  return (
    <MessageState
      role="alert"
      icon={<AlertTriangleIcon aria-hidden className="text-danger size-8" />}
      title={props.title ?? t("common.errorTitle")}
      action={
        onRetry ? (
          <Button variant="outline" onClick={onRetry}>
            <RotateCwIcon aria-hidden /> {t("common.retry")}
          </Button>
        ) : (
          props.action
        )
      }
      {...props}
    />
  );
}

export function ForbiddenState(props: MessageStateProps) {
  const t = useT();
  return (
    <MessageState
      role="alert"
      icon={<LockIcon aria-hidden className="size-8" />}
      title={props.title ?? t("common.forbiddenTitle")}
      message={props.message ?? t("common.forbiddenBody")}
      {...props}
    />
  );
}
