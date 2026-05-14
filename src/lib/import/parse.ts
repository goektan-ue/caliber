/**
 * Read an uploaded .xlsx, .xls, or .csv buffer and produce a list of plain
 * objects keyed by the first-row column headers. All values come back as
 * trimmed strings — type coercion happens in the import action, not here.
 */

import * as XLSX from "xlsx";

export interface ParsedSheet {
  headers: string[];
  rows: Array<Record<string, string>>;
  totalRows: number;
}

export function parseSpreadsheet(buffer: ArrayBuffer | Uint8Array): ParsedSheet {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const workbook = XLSX.read(bytes, { type: "array", raw: false });

  // First sheet only — multi-sheet imports get added later if firms ask.
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return { headers: [], rows: [], totalRows: 0 };
  const sheet = workbook.Sheets[firstSheetName];
  if (!sheet) return { headers: [], rows: [], totalRows: 0 };

  // defval: "" so missing cells become empty strings, not undefined.
  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
  if (json.length === 0) return { headers: [], rows: [], totalRows: 0 };

  const headers = Object.keys(json[0]);
  const rows = json.map((row) => {
    const out: Record<string, string> = {};
    for (const h of headers) {
      const v = row[h];
      out[h] = v === null || v === undefined ? "" : String(v).trim();
    }
    return out;
  });

  return { headers, rows, totalRows: rows.length };
}
