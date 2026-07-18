const API_URL = "https://api.anthropic.com/v1/messages";
const MODEL = process.env.CLAUDE_MODEL || "claude-sonnet-5";

function buildSystemPrompt() {
  return [
    "You are a helpful assistant that answers questions using ONLY the",
    "provided document excerpts. Follow these rules strictly:",
    "- Base every claim in your answer on the excerpts given to you.",
    "- If the excerpts don't contain the answer, say so plainly instead",
    "  of guessing.",
    "- When you use an excerpt, reference it inline like [1], [2] etc.,",
    "  matching the numbers given to each excerpt.",
    "- Keep answers concise and directly responsive to the question.",
  ].join("\n");
}

function buildUserMessage(question, contextChunks, history) {
  const context = contextChunks
    .map((c, i) => {
      const location = c.page ? `, page ${c.page}` : "";
      return `[${i + 1}] (from "${c.docName}"${location})\n${c.text}`;
    })
    .join("\n\n");

  const historyBlock =
    history && history.length
      ? `Previous conversation:\n${history
          .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
          .join("\n")}\n\n`
      : "";

  return (
    `${historyBlock}Document excerpts:\n${context || "(no relevant excerpts found)"}\n\n` +
    `Question: ${question}`
  );
}

export async function askClaude({ question, contextChunks, history }) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    const err = new Error(
      "ANTHROPIC_API_KEY is not set. Add it to server/.env (see .env.example)."
    );
    err.status = 500;
    throw err;
  }

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1024,
      system: buildSystemPrompt(),
      messages: [
        {
          role: "user",
          content: buildUserMessage(question, contextChunks, history),
        },
      ],
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    const err = new Error(`Claude API error (${response.status}): ${detail}`);
    err.status = response.status;
    throw err;
  }

  const data = await response.json();
  const textBlock = data.content?.find((block) => block.type === "text");
  return textBlock?.text ?? "";
}
