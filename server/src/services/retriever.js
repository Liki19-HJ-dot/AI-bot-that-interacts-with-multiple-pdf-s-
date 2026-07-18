import natural from "natural";

const { TfIdf } = natural;

/**
 * Retrieves the top-K most relevant chunks for a query using TF-IDF
 * cosine-style scoring. This keeps the project dependency-free of any
 * external embedding API — everything runs locally. If you want true
 * semantic (embedding-based) search, swap this module for a call to
 * an embeddings API (OpenAI, Gemini, Voyage, etc.) plus a vector index
 * like FAISS or a hosted vector DB, and keep the same return shape.
 */
export function retrieveRelevantChunks(query, candidateChunks, topK = 5) {
  if (candidateChunks.length === 0) return [];

  const tfidf = new TfIdf();
  candidateChunks.forEach((chunk) => tfidf.addDocument(chunk.text));

  const scored = [];
  tfidf.tfidfs(query, (index, score) => {
    scored.push({ index, score });
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map((s) => ({ ...candidateChunks[s.index], score: s.score }));
}
