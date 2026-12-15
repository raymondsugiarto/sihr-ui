"use client";

import * as React from "react";
import { useT } from "@hr/core/i18n";
import { SearchSelect, type SelectOption } from "@hr/ui/components/search-select";
import { useDebouncedValue } from "@hr/ui/hooks/use-debounced-value";
import { api } from "@/lib/api";

const SEARCH_LIMIT = 20;

interface TenantSelectProps {
  id?: string;
  value: SelectOption | null;
  onChange: (value: SelectOption | null) => void;
  placeholder?: string;
  disabled?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  "aria-label"?: string;
}

/** Company picker backed by the platform tenants API (debounced server search). */
export function TenantSelect({ value, onChange, placeholder, ...rest }: TenantSelectProps) {
  const t = useT();
  const [query, setQuery] = React.useState("");
  const debounced = useDebouncedValue(query.trim(), 250);
  const [options, setOptions] = React.useState<SelectOption[]>([]);

  React.useEffect(() => {
    const ctrl = new AbortController();
    api.tenants
      .list({ search: debounced || undefined, page: 1, pageSize: SEARCH_LIMIT }, ctrl.signal)
      .then((res) =>
        setOptions(res.items.map((tn) => ({ value: tn.id, label: tn.name, description: tn.code }))),
      )
      .catch(() => {
        if (!ctrl.signal.aborted) setOptions([]);
      });
    return () => ctrl.abort();
  }, [debounced]);

  return (
    <SearchSelect
      options={options}
      value={value}
      onChange={onChange}
      onSearch={setQuery}
      placeholder={placeholder}
      emptyText={t("admin.billing.invoices.tenantEmpty")}
      {...rest}
    />
  );
}
