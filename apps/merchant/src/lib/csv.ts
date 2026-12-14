import { EMPLOYEE_CSV_COLUMNS, EMPLOYEE_CSV_REQUIRED } from "@hr/api/merchant";

/** Splits one CSV line (RFC 4180 quoting) into cells. */
export function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

export interface CsvPrecheck {
  header: string[];
  dataRows: number;
  missingRequired: string[];
  unknownColumns: string[];
}

/**
 * Client-side sanity check before upload (the server validates every row and the import is
 * all-or-nothing): header present, required columns present, row count.
 */
export function precheckEmployeeCsv(text: string): CsvPrecheck {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((l) => l.trim() !== "");
  const header = lines.length > 0 ? parseCsvLine(lines[0]!) : [];
  const known = new Set<string>(EMPLOYEE_CSV_COLUMNS);
  return {
    header,
    dataRows: Math.max(0, lines.length - 1),
    missingRequired: EMPLOYEE_CSV_REQUIRED.filter((c) => !header.includes(c)),
    unknownColumns: header.filter((h) => h !== "" && !known.has(h)),
  };
}

/** A header-only template with one example row. */
export function employeeCsvTemplate(): string {
  const header = EMPLOYEE_CSV_COLUMNS.join(",");
  const example = [
    "EMP001",
    "Budi Santoso",
    "budi@example.com",
    "+62811111111",
    "male",
    "1990-05-17",
    "Jl. Sudirman 1, Jakarta",
    "Siti Santoso",
    "+62822222222",
    "spouse",
    "OPS",
    "STAFF",
    "",
    "HQ",
    "2026-01-05",
    "permanent",
    "active",
    "",
  ].join(",");
  return `${header}\n${example}\n`;
}
