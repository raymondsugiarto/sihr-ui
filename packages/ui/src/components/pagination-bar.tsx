"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";

interface PaginationBarProps {
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}

/** Prev/next with "Page X of Y"; buttons are disabled at the bounds. */
export function PaginationBar({ page, totalPages, totalItems, onPageChange }: PaginationBarProps) {
  const t = useT();
  const pages = Math.max(1, totalPages);
  return (
    <nav
      aria-label={t("common.pagination")}
      className="flex flex-wrap items-center justify-between gap-2 pt-2"
    >
      <p className="text-small text-text-muted">{t("common.totalItems", { count: totalItems })}</p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="h-10"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          <ChevronLeftIcon aria-hidden /> {t("common.previous")}
        </Button>
        <span className="text-small tabular-nums">{t("common.pageOf", { page, pages })}</span>
        <Button
          variant="outline"
          size="sm"
          className="h-10"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pages}
        >
          {t("common.next")} <ChevronRightIcon aria-hidden />
        </Button>
      </div>
    </nav>
  );
}
