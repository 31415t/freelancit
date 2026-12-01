export type CsvCell = string | number | null;

function protectSpreadsheetFormula(value: string): string {
  return /^[\t\r\n ]*[=+\-@]/.test(value) ? `'${value}` : value;
}

function encodeCell(value: CsvCell): string {
  const text =
    typeof value === "number"
      ? String(value)
      : protectSpreadsheetFormula(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

export function serializeCsv(rows: readonly (readonly CsvCell[])[]): string {
  return rows.map((row) => row.map(encodeCell).join(",")).join("\r\n");
}
