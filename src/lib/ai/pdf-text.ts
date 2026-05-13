/**
 * PDF text extraction via unpdf — a serverless-friendly fork of pdfjs that
 * works in Node, edge runtimes, and Bun without native deps.
 */

import { extractText, getDocumentProxy } from "unpdf";

export interface PdfExtractionResult {
  text: string;
  pageCount: number;
}

/**
 * Extract plain text from a PDF buffer. Returns the joined text plus the page
 * count for metadata purposes. Throws on parse failure — callers should treat
 * embedding as best-effort and let the upload itself succeed.
 */
export async function extractPdfText(
  buffer: ArrayBuffer | Uint8Array,
): Promise<PdfExtractionResult> {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const pdf = await getDocumentProxy(bytes);
  // mergePages: false gives us an array, which we join — keeps the types simple.
  const result = await extractText(pdf, { mergePages: false });
  const pages = (result.text as string[]) ?? [];
  return {
    text: pages.join("\n\n"),
    pageCount: result.totalPages ?? pages.length,
  };
}
