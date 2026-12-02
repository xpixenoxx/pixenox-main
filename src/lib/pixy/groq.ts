import "server-only";
import Groq from "groq-sdk";
import { buildSystemPrompt, buildUserPrompt } from "./prompts";
import { ChatRequestBody } from "./types";
import {
  SERVICES_EXPLORE_INTENT,
  STEP_INTENT,
  WILDCARD_REJECT_INTENT,
} from "./conversation";

let client: Groq | null = null;

function getClient(): Groq | null {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;
  if (!client) client = new Groq({ apiKey, timeout: 5500 });
  return client;
}

export interface GroqTurn {
  messages: string[];
  tone: string;
}

/**
 * Asks Groq how Pixy should phrase the current step's message.
 * Returns null on any failure (missing key, network error, bad JSON) so the
 * caller can fall back to a predefined line — the conversation must never
 * depend on this succeeding.
 */
export async function generatePixyMessage(body: ChatRequestBody): Promise<GroqTurn | null> {
  const groq = getClient();
  if (!groq) return null;

  try {
    const isExploreServices =
      body.step === "services" && body.userInput === "Explore services";
    const stepIntent =
      body.step === "services" && body.wildcardRejected
        ? WILDCARD_REJECT_INTENT
        : isExploreServices
          ? SERVICES_EXPLORE_INTENT
          : STEP_INTENT[body.step];

    const completion = await groq.chat.completions.create({
      model: "qwen/qwen3.8-27b",
      reasoning_effort: "none",
      temperature: 0.78,
      presence_penalty: 0.4,
      frequency_penalty: 0.6,
      max_completion_tokens: isExploreServices ? 620 : 360,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: buildSystemPrompt(body.language, body.step, isExploreServices) },
        { role: "user", content: buildUserPrompt(body, stepIntent) },
      ],
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.messages) || parsed.messages.length === 0) return null;

    return {
      messages: parsed.messages.map((m: any) => String(m).trim()).filter(Boolean),
      tone: typeof parsed.tone === "string" ? parsed.tone : "neutral",
    };
  } catch (err) {
    // Network error, timeout, malformed JSON, rate limit, etc. — fail closed.
    console.error("Groq API Error:", err);
    return null;
  }
}
