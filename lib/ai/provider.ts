import { createOpenAI } from "@ai-sdk/openai";
import { createGroq } from "@ai-sdk/groq";
import type { LanguageModelV1 } from "ai";
import type { AIEngineMode } from "@/types";

function isValidSecret(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (trimmed.length < 15) return false;
  if (trimmed.includes("your-openai") || trimmed.includes("your-groq")) {
    return false;
  }
  return true;
}

export function getAIEngineMode(): AIEngineMode {
  if (isValidSecret(process.env.OPENAI_API_KEY)) {
    return "openai";
  }
  if (isValidSecret(process.env.GROQ_API_KEY)) {
    return "groq";
  }
  return "local-heuristic";
}

export function resolveLanguageModel(): {
  model: LanguageModelV1 | null;
  mode: AIEngineMode;
} {
  if (isValidSecret(process.env.OPENAI_API_KEY)) {
    const openai = createOpenAI({
      apiKey: process.env.OPENAI_API_KEY.trim(),
    });
    const modelId = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
    return {
      model: openai(modelId),
      mode: "openai",
    };
  }

  if (isValidSecret(process.env.GROQ_API_KEY)) {
    const groq = createGroq({
      apiKey: process.env.GROQ_API_KEY.trim(),
    });
    const modelId =
      process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile";
    return {
      model: groq(modelId),
      mode: "groq",
    };
  }

  return {
    model: null,
    mode: "local-heuristic",
  };
}
