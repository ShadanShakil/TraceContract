import { generateObject } from "ai";
import { resolveLanguageModel } from "@/lib/ai/provider";
import { ParsedContractSchema } from "@/lib/ai/schemas";
import type { AIEngineMode, ParsedContractResult, ParsedScopeDraftItem } from "@/types";

function splitTitleAndDescription(line: string): ParsedScopeDraftItem {
  const cleaned = line.replace(/^[-*•\d.)\s]+/, "").trim();
  const colonIdx = cleaned.indexOf(":");

  if (colonIdx > 3 && colonIdx < 80) {
    return {
      title: cleaned.slice(0, colonIdx).trim(),
      description: cleaned.slice(colonIdx + 1).trim() || cleaned,
    };
  }

  const words = cleaned.split(/\s+/);
  const title =
    words.length <= 7 ? cleaned : `${words.slice(0, 6).join(" ")}…`;
  return {
    title,
    description: cleaned,
  };
}

function parseContractLocally(rawText: string): ParsedContractResult {
  const lines = rawText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  type Section = "none" | "deliverables" | "exclusions" | "revisions" | "timeline";
  let currentSection: Section = "none";

  const deliverables: ParsedScopeDraftItem[] = [];
  const exclusions: ParsedScopeDraftItem[] = [];
  const revisionLines: string[] = [];
  const timelineLines: string[] = [];

  let suggestedProjectName: string | undefined;
  let suggestedClientName: string | undefined;
  let suggestedHourlyRate: number | undefined;

  for (const line of lines) {
    const lower = line.toLowerCase();

    if (!suggestedProjectName && (lower.includes("statement of work") || lower.includes("sow"))) {
      const parts = line.split(/[—–-]/);
      if (parts.length > 1) {
        const candidate = parts.slice(1).join(" - ").trim();
        if (candidate.length >= 3) suggestedProjectName = candidate;
      }
    }

    if (!suggestedClientName && /^client\s*:/i.test(line)) {
      suggestedClientName = line.replace(/^client\s*:/i, "").trim();
    }

    if (!suggestedHourlyRate) {
      const rateMatch = line.match(/\$(\d{2,4})\s*(?:\/\s*hr|\/\s*hour|per\s+hour)/i);
      if (rateMatch) {
        suggestedHourlyRate = Number(rateMatch[1]);
      }
    }

    const isHeading =
      /^(\d+\.|#{1,3})\s*/.test(line) ||
      (line === line.toUpperCase() && line.length > 4 && line.length < 75);

    if (isHeading) {
      if (
        lower.includes("exclusion") ||
        lower.includes("out of scope") ||
        lower.includes("not included")
      ) {
        currentSection = "exclusions";
        continue;
      }
      if (
        lower.includes("deliverable") ||
        lower.includes("included scope") ||
        lower.includes("scope of work") ||
        lower.includes("in scope")
      ) {
        currentSection = "deliverables";
        continue;
      }
      if (lower.includes("revision")) {
        currentSection = "revisions";
        continue;
      }
      if (lower.includes("timeline") || lower.includes("schedule") || lower.includes("milestone")) {
        currentSection = "timeline";
        continue;
      }
    }

    const isBullet = /^[-*•]/.test(line) || /^\d+\)\s/.test(line);

    if (currentSection === "deliverables" && (isBullet || line.length > 20)) {
      deliverables.push(splitTitleAndDescription(line));
    } else if (currentSection === "exclusions" && (isBullet || line.length > 20)) {
      exclusions.push(splitTitleAndDescription(line));
    } else if (currentSection === "revisions") {
      revisionLines.push(line.replace(/^[-*•]\s*/, ""));
    } else if (currentSection === "timeline") {
      timelineLines.push(line.replace(/^[-*•]\s*/, ""));
    } else if (
      lower.includes("excluded") ||
      lower.includes("out of scope") ||
      lower.includes("not included")
    ) {
      exclusions.push(splitTitleAndDescription(line));
    } else if (lower.includes("revision") && /\d+/.test(line)) {
      revisionLines.push(line.replace(/^[-*•]\s*/, ""));
    } else if (
      (lower.includes("timeline:") || lower.includes("duration:") || lower.includes("weeks")) &&
      timelineLines.length === 0
    ) {
      timelineLines.push(line.replace(/^[-*•]\s*/, ""));
    }
  }

  // Fallback extraction if contract used freeform prose without explicit headers
  if (deliverables.length === 0) {
    const bulletLines = lines.filter((l) => /^[-*•]/.test(l));
    if (bulletLines.length > 0) {
      for (const b of bulletLines.slice(0, 6)) {
        deliverables.push(splitTitleAndDescription(b));
      }
    } else {
      const sentences = rawText
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 25)
        .slice(0, 4);
      for (const s of sentences) {
        deliverables.push(splitTitleAndDescription(s));
      }
    }
  }

  if (deliverables.length === 0) {
    deliverables.push({
      title: "Core Statement of Work Deliverables",
      description: rawText.slice(0, 280),
    });
  }

  if (exclusions.length === 0) {
    exclusions.push({
      title: "Unlisted Features & Third-Party Integrations",
      description:
        "Any functionality, custom API integration, or platform not explicitly listed under Included Deliverables requires a formal Change Order.",
    });
  }

  return {
    deliverables: deliverables.slice(0, 12),
    exclusions: exclusions.slice(0, 12),
    revision_limit:
      revisionLines.join(" ").trim() ||
      "Up to 2 consolidated rounds of design/feature revisions; additional rounds billed at the project hourly rate.",
    timeline_summary:
      timelineLines.join(" ").trim() ||
      "Delivery per milestone dates defined in the signed Statement of Work.",
    suggested_project_name: suggestedProjectName,
    suggested_client_name: suggestedClientName,
    suggested_hourly_rate: suggestedHourlyRate,
  };
}

export async function parseContractText(rawSowText: string): Promise<{
  parsed: ParsedContractResult;
  engine: AIEngineMode;
}> {
  const { model, mode } = resolveLanguageModel();

  if (model) {
    try {
      const { object } = await generateObject({
        model,
        schema: ParsedContractSchema,
        temperature: 0.1,
        system: [
          "You are an expert software agency contract analyst specializing in Statements of Work (SOW).",
          "Extract structured scope governance rules with precision.",
          "Separate concrete Included Deliverables from Explicit Exclusions.",
          "Capture exact revision round limits and timeline milestones.",
          "Never hallucinate deliverables that are not present in the contract text.",
        ].join(" "),
        prompt: `Parse the following Statement of Work (SOW) into structured deliverables, explicit exclusions, revision limits, and timeline summary:\n\n---\n${rawSowText.slice(0, 24000)}\n---`,
      });

      return {
        parsed: object,
        engine: mode,
      };
    } catch (err) {
      console.error("[TraceContract] LLM contract parsing failed, using local fallback:", err);
    }
  }

  return {
    parsed: parseContractLocally(rawSowText),
    engine: "local-heuristic",
  };
}
