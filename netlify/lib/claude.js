import Anthropic from "@anthropic-ai/sdk";

export const MODEL = "claude-sonnet-5-5";

/**
 * Ask Claude for a JSON object. Returns the parsed object, or null on any failure
 * (no key, timeout, refusal, unparseable output) so callers can fall back.
 */
export async function askClaudeJSON({ system, messages, maxTokens = 4000 }) {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  try {
    // Short timeout, no retries: Netlify kills sync functions at ~10s, and the canned
    // fallback must have time to answer so the demo never breaks.
    const client = new Anthropic({ timeout: 8500, maxRetries: 0 });
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: maxTokens,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system,
      messages,
    });
    if (response.stop_reason === "refusal" || response.stop_reason === "max_tokens") return null;
    const text = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");
    return extractJSON(text);
  } catch (err) {
    console.error("Claude call failed:", err?.status || "", err?.message || err);
    return null;
  }
}

function extractJSON(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
