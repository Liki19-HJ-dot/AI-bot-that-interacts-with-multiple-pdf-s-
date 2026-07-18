import { Router } from "express";
import multer from "multer";
import { processPdf, processText } from "../services/pdfProcessor.js";
import { addDocument, listDocuments, removeDocument } from "../services/store.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB per file
});

const router = Router();

router.get("/", (req, res) => {
  res.json({ documents: listDocuments() });
});

router.post("/", upload.array("files", 10), async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: "No files were uploaded." });
  }

  try {
    const results = [];
    for (const file of req.files) {
      const isPdf =
        file.mimetype === "application/pdf" || file.originalname.toLowerCase().endsWith(".pdf");

      const extractedChunks = isPdf
        ? await processPdf(file.buffer)
        : processText(file.buffer);

      if (extractedChunks.length === 0) {
        results.push({ name: file.originalname, error: "No extractable text found." });
        continue;
      }

      const doc = addDocument({ name: file.originalname, extractedChunks });
      results.push(doc);
    }

    res.status(201).json({ documents: results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to process one or more files." });
  }
});

router.delete("/:id", (req, res) => {
  const removed = removeDocument(req.params.id);
  if (!removed) return res.status(404).json({ error: "Document not found." });
  res.status(204).send();
});

export default router;
