# Stacks — Chat with your documents

A full-stack RAG (Retrieval-Augmented Generation) chatbot. Upload PDFs or text
files, ask questions in plain English, and get answers grounded in your
documents, with source citations back to the exact passage and page.

**Stack:** React (Vite) frontend + Node.js/Express backend, TF-IDF retrieval,
Claude API for generation.

## How it works

1. You upload a PDF/text file. The backend extracts the text, splits it into
   overlapping chunks, and keeps them in memory (`server/src/services/store.js`).
2. When you ask a question, the backend scores every chunk against your
   question with TF-IDF (`server/src/services/retriever.js`) and pulls the
   top 5 most relevant ones.
3. Those chunks are stuffed into a prompt and sent to the Claude API
   (`server/src/services/claudeClient.js`), which is instructed to answer
   only from the given excerpts and cite them as `[1]`, `[2]`, etc.
4. The frontend shows the answer plus the source excerpts it was built from,
   styled as little index cards.

No external vector database or embeddings API is required — retrieval runs
entirely locally, so the only key you need is an Anthropic API key.

## Project structure

```
server/     Express API (upload, retrieval, chat)
client/     React app (Vite)
```

## Setup

### 1. Backend

```bash
cd server
npm install
cp .env.example .env
# edit .env and paste your ANTHROPIC_API_KEY
npm run dev
```

Runs on `http://localhost:8787`.

### 2. Frontend

```bash
cd client
npm install
npm run dev
```

Runs on `http://localhost:5173` and proxies `/api` requests to the backend.

Open `http://localhost:5173`, upload a PDF, and start asking questions.

## API reference

| Method | Route              | Description                          |
| ------ | ------------------ | ------------------------------------- |
| GET    | `/api/documents`   | List uploaded documents               |
| POST   | `/api/documents`   | Upload files (multipart `files[]`)    |
| DELETE | `/api/documents/:id` | Remove a document                   |
| POST   | `/api/chat`        | `{ message, documentIds?, history? }` |

## Possible next steps

- Swap the TF-IDF retriever for real embeddings (OpenAI, Gemini, Voyage) plus
  a vector index (FAISS, Chroma, Pinecone) for stronger semantic search.
- Persist documents to a real database instead of in-memory storage.
- Stream the Claude response token-by-token instead of waiting for the full
  reply.
- Add multi-user auth so documents are scoped per user.
