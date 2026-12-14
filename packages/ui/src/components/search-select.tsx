"use client";

import * as React from "react";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@hr/ui/components/combobox";

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

interface SearchSelectProps {
  id?: string;
  options: SelectOption[];
  value: SelectOption | null;
  onChange: (value: SelectOption | null) => void;
  /** Server-side search: called with the typed text (debounce in the caller's hook). */
  onSearch?: (query: string) => void;
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
  className?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  "aria-label"?: string;
}

/** Searchable single select (shadcn Combobox) for long, server-filtered lists (employees). */
export function SearchSelect({
  id,
  options,
  value,
  onChange,
  onSearch,
  placeholder,
  emptyText,
  disabled,
  className,
  ...aria
}: SearchSelectProps) {
  // Keep the selected option in the list so the combobox can render it.
  const items = React.useMemo(() => {
    if (!value || options.some((o) => o.value === value.value)) return options;
    return [value, ...options];
  }, [options, value]);

  return (
    <Combobox<SelectOption>
      items={items}
      value={value}
      onValueChange={(v) => onChange(v ?? null)}
      onInputValueChange={(q) => onSearch?.(q)}
      filter={onSearch ? null : undefined}
      itemToStringLabel={(o) => o.label}
      isItemEqualToValue={(a, b) => a.value === b.value}
      disabled={disabled}
    >
      <ComboboxInput
        id={id}
        placeholder={placeholder}
        showClear={!!value}
        className={className ?? "w-full"}
        {...aria}
      />
      <ComboboxContent>
        <ComboboxEmpty>{emptyText}</ComboboxEmpty>
        <ComboboxList>
          {(item: SelectOption) => (
            <ComboboxItem key={item.value} value={item}>
              <span className="flex min-w-0 flex-col">
                <span className="truncate">{item.label}</span>
                {item.description ? (
                  <span className="text-caption text-text-muted truncate">{item.description}</span>
                ) : null}
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
