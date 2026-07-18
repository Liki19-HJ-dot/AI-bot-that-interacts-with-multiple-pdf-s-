import pdfParse from "pdf-parse/lib/pdf-parse.js";

const CHUNK_SIZE = 900; // characters per chunk
const CHUNK_OVERLAP = 150; // characters of overlap between chunks

/**
 * Extracts raw text from a PDF buffer, page by page, so we can keep
 * track of which page each chunk came from.
 */
async function extractPages(buffer) {
  const pages = [];
  await pdfParse(buffer, {
    pagerender: async (pageData) => {
      const textContent = await pageData.getTextContent();
      const text = textContent.items.map((item) => item.str).join(" ");
      pages.push(text);
      return text;
    },
  });
  return pages;
}

/**
 * Splits a page's text into overlapping chunks, trying to break on
 * sentence boundaries where possible instead of mid-word.
 */
function chunkText(text) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];

  const chunks = [];
  let start = 0;

  while (start < cleaned.length) {
    let end = Math.min(start + CHUNK_SIZE, cleaned.length);

    if (end < cleaned.length) {
      const boundary = cleaned.lastIndexOf(". ", end);
      if (boundary > start + CHUNK_SIZE * 0.5) {
        end = boundary + 1;
      }
    }

    const chunk = cleaned.slice(start, end).trim();
    if (chunk) chunks.push(chunk);

    if (end >= cleaned.length) break;
    start = end - CHUNK_OVERLAP;
  }

  return chunks;
}

/**
 * Processes a PDF buffer into an array of { text, page } chunks
 * ready to be indexed.
 */
export async function processPdf(buffer) {
  const pages = await extractPages(buffer);
  const chunks = [];

  pages.forEach((pageText, index) => {
    const pageChunks = chunkText(pageText);
    pageChunks.forEach((text) => {
      chunks.push({ text, page: index + 1 });
    });
  });

  // Fallback: some PDFs don't expose per-page text via pagerender.
  if (chunks.length === 0) {
    const { text } = await pdfParse(buffer);
    chunkText(text).forEach((c) => chunks.push({ text: c, page: null }));
  }

  return chunks;
}

/**
 * Processes a plain text buffer the same way, for .txt uploads.
 */
export function processText(buffer) {
  const text = buffer.toString("utf-8");
  return chunkText(text).map((c) => ({ text: c, page: null }));
}
