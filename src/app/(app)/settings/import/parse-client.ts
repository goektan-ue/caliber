/**
 * Client-side spreadsheet parser. Mirrors the server parser so we can read
 * the file once on preview and reuse the rows on import without a second
 * upload round-trip.
 */

import * as XLSX from "xlsx";

export async function parseClientSide(file: File): Promise<Array<Record<string, string>>> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(new Uint8Array(buffer), { type: "array", raw: false });
  const first = workbook.SheetNames[0];
  if (!first) return [];
  const sheet = workbook.Sheets[first];
  if (!sheet) return [];

  const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
  const headers = json[0] ? Object.keys(json[0]) : [];
  return json.map((row) => {
    const out: Record<string, string> = {};
    for (const h of headers) {
      const v = row[h];
      out[h] = v === null || v === undefined ? "" : String(v).trim();
    }
    return out;
  });
}
