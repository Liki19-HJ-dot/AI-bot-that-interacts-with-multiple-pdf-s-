import { Router } from "express";
import { getChunksForDocs, isEmpty } from "../services/store.js";
import { retrieveRelevantChunks } from "../services/retriever.js";
import { askClaude } from "../services/claudeClient.js";

const router = Router();

router.post("/", async (req, res) => {
  const { message, documentIds, history } = req.body ?? {};

  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "A 'message' string is required." });
  }

  if (isEmpty()) {
    return res.status(400).json({
      error: "Upload at least one document before asking a question.",
    });
  }

  try {
    const candidates = getChunksForDocs(documentIds);
    const topChunks = retrieveRelevantChunks(message, candidates, 5);

    const answer = await askClaude({
      question: message,
      contextChunks: topChunks,
      history: Array.isArray(history) ? history.slice(-6) : [],
    });

    res.json({
      answer,
      sources: topChunks.map((c) => ({
        docId: c.docId,
        docName: c.docName,
        page: c.page,
        snippet: c.text.slice(0, 220),
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({ error: err.message || "Chat request failed." });
  }
});

export default router;
