import { randomUUID } from "crypto";

/**
 * Very small in-memory store. Good enough for a demo / single-user run.
 * Swap this out for a real database or vector DB (Pinecone, Chroma, etc.)
 * if you want persistence across restarts or multiple concurrent users.
 */

const documents = new Map(); // id -> { id, name, pages, chunkCount, createdAt }
const chunks = []; // { id, docId, docName, page, text }

export function addDocument({ name, extractedChunks }) {
  const docId = randomUUID();

  documents.set(docId, {
    id: docId,
    name,
    chunkCount: extractedChunks.length,
    createdAt: new Date().toISOString(),
  });

  extractedChunks.forEach(({ text, page }) => {
    chunks.push({
      id: randomUUID(),
      docId,
      docName: name,
      page,
      text,
    });
  });

  return documents.get(docId);
}

export function listDocuments() {
  return Array.from(documents.values());
}

export function removeDocument(docId) {
  const existed = documents.delete(docId);
  if (!existed) return false;

  for (let i = chunks.length - 1; i >= 0; i -= 1) {
    if (chunks[i].docId === docId) chunks.splice(i, 1);
  }
  return true;
}

export function getAllChunks() {
  return chunks;
}

export function getChunksForDocs(docIds) {
  if (!docIds || docIds.length === 0) return chunks;
  const allowed = new Set(docIds);
  return chunks.filter((c) => allowed.has(c.docId));
}

export function isEmpty() {
  return documents.size === 0;
}
