import { generateObject } from "ai";
import { resolveLanguageModel } from "@/lib/ai/provider";
import { ScopeAnalysisSchema } from "@/lib/ai/schemas";
import { formatCurrency, roundCurrency } from "@/lib/utils";
import type { AIEngineMode, Project, ScopeItem } from "@/types";

export interface ScopeAnalysisResult {
  is_scope_creep: boolean;
  confidence_score: number;
  contract_gap_reasoning: string;
  estimated_hours: number;
  calculated_cost: number;
  suggested_reply: string;
  engine: AIEngineMode;
}

interface FeatureDetectorRule {
  id: string;
  label: string;
  patterns: RegExp[];
  baseHours: number;
  categoryHint: string;
}

const OUT_OF_SCOPE_RULES: FeatureDetectorRule[] = [
  {
    id: "apple-pay-wallets",
    label: "Apple Pay / Google Pay / BNPL Checkout",
    patterns: [/\bapple\s*pay\b/i, /\bgoogle\s*pay\b/i, /\bklarna\b/i, /\baffirm\b/i, /\bafterpay\b/i, /\bcrypto\s*pay/i],
    baseHours: 6,
    categoryHint: "digital wallet or alternative payment gateway integration",
  },
  {
    id: "dark-mode",
    label: "Dark Mode / Multi-Theme System",
    patterns: [/\bdark\s*mode\b/i, /\btheme\s*toggle\b/i, /\btheme\s*switch/i, /\blight\s*and\s*dark\b/i],
    baseHours: 5,
    categoryHint: "multi-theme / dark mode UI system",
  },
  {
    id: "mobile-app",
    label: "Native Mobile App (iOS / Android)",
    patterns: [/\bmobile\s*app\b/i, /\bios\s*app\b/i, /\bandroid\s*app\b/i, /\breact\s*native\b/i, /\bapp\s*store\b/i],
    baseHours: 32,
    categoryHint: "native mobile application development",
  },
  {
    id: "erp-crm-integration",
    label: "Third-Party ERP / CRM Integration",
    patterns: [/\bsap\b/i, /\bnetsuite\b/i, /\bsalesforce\b/i, /\bhubspot\b/i, /\berp\b/i, /\bcrm\s*(?:sync|integrat)/i, /\bquickbooks\b/i, /\bshopify\s*sync\b/i],
    baseHours: 14,
    categoryHint: "third-party ERP/CRM data integration",
  },
  {
    id: "sso-saml",
    label: "Enterprise SSO / SAML Authentication",
    patterns: [/\bsso\b/i, /\bsaml\b/i, /\bokta\b/i, /\bazure\s*ad\b/i, /\bactive\s*directory\b/i],
    baseHours: 10,
    categoryHint: "enterprise SSO/SAML authentication",
  },
  {
    id: "ai-chatbot",
    label: "AI Chatbot / Copilot / Recommendation Engine",
    patterns: [/\bai\s*(?:chat|bot|assistant|copilot|recommend)/i, /\bchatbot\b/i, /\bchatgpt\b/i, /\bllm\b/i, /\bmachine\s*learning\b/i],
    baseHours: 16,
    categoryHint: "AI/LLM feature development",
  },
  {
    id: "loyalty-subscriptions",
    label: "Loyalty Points / Recurring Subscriptions",
    patterns: [/\bloyalty\b/i, /\breward\s*points?\b/i, /\bauto[- ]?ship\b/i, /\bsubscription\s*(?:box|billing|tier|model)/i, /\breferral\s*program\b/i],
    baseHours: 14,
    categoryHint: "loyalty or recurring billing engine",
  },
  {
    id: "i18n-multilang",
    label: "Multi-Language Localization (i18n)",
    patterns: [/\bmulti[- ]?lang/i, /\bi18n\b/i, /\bspanish\b/i, /\bfrench\b/i, /\bgerman\b/i, /\barabic\b/i, /\btranslat(?:e|ion)\b/i, /\bmulti[- ]?currency\b/i],
    baseHours: 12,
    categoryHint: "internationalization and multi-language/currency support",
  },
  {
    id: "design-overhaul",
    label: "Full Redesign / Extra Revision Round",
    patterns: [/\bredesign\b/i, /\boverhaul\b/i, /\bcompletely\s*(?:change|redo|rework)\b/i, /\b(3rd|third|4th|fourth|extra|another)\s*revision/i, /\bnew\s*brand\s*(?:direction|look)\b/i],
    baseHours: 8,
    categoryHint: "design overhaul or additional revision cycle beyond SOW limits",
  },
  {
    id: "analytics-exports",
    label: "Custom Reporting / PDF Exports / Webhooks",
    patterns: [/\bexport\s*(?:to\s*)?(?:pdf|excel|csv)\b/i, /\bcustom\s*report/i, /\bslack\s*(?:bot|notif|integrat)/i, /\bsms\s*(?:alert|notif|twilio)/i, /\bwhatsapp\b/i],
    baseHours: 7,
    categoryHint: "custom reporting or external notification integration",
  },
];

const CASUAL_OR_STATUS_PATTERNS = [
  /^(hi|hey|hello|good\s*(morning|afternoon|evening)|thanks|thank\s*you|awesome|looks\s*great|sounds\s*good|perfect|got\s*it)[!.,\s]*$/i,
  /\b(how(?:'s| is)\s+(?:it|the|everything)|quick\s*check[- ]?in|status\s*update|progress\s*update|are\s*we\s*on\s*track|ready\s*for\s*(?:our|the)\s*(?:review|demo|call|meeting)|staging\s*link|thanks\s*for)\b/i,
];

const ADDITIVE_ASK_PATTERNS = [
  /\bcan\s+(?:we|you)\s+(?:also\s+)?(?:add|build|include|integrate|connect|wire\s*up|create|implement|support|throw\s*in|squeeze\s*in)\b/i,
  /\bwould\s+(?:it\s+be\s+possible|love\s+to\s+add)\b/i,
  /\bquick\s+(?:favor|ask|addition|tweak)\b/i,
  /\bwhile\s+you(?:'re|\s+are)\s+(?:at\s+it|in\s+there)\b/i,
  /\bbefore\s+(?:friday|launch|monday|demo|release)\b/i,
  /\bneed\s+(?:you\s+)?to\s+(?:add|build|integrate|redesign)\b/i,
];

function tokenizeKeywords(text: string): string[] {
  const stopWords = new Set([
    "with", "from", "that", "this", "into", "your", "their", "about", "will",
    "have", "been", "were", "what", "when", "where", "which", "would", "could",
    "should", "there", "these", "those", "phase", "scope", "explicitly", "excluded",
    "included", "basic", "standard", "custom", "project", "client", "system",
  ]);
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !stopWords.has(w));
}

function analyzeMessageLocally(
  project: Project,
  scopeItems: ScopeItem[],
  message: string,
  senderName?: string
): ScopeAnalysisResult {
  const trimmed = message.trim();
  const deliverables = scopeItems.filter((i) => i.category === "deliverable");
  const exclusions = scopeItems.filter((i) => i.category === "exclusion");
  const revisionItem = scopeItems.find((i) => i.category === "revision_limit");

  const deliverableCorpus = deliverables
    .map((d) => `${d.title} ${d.description}`)
    .join(" ")
    .toLowerCase();

  // 1. Detect matched out-of-scope rules (skipping any that are actually covered in deliverables)
  const matchedRules = OUT_OF_SCOPE_RULES.filter((rule) => {
    const matchesMessage = rule.patterns.some((p) => p.test(trimmed));
    if (!matchesMessage) return false;
    const alreadyInDeliverables = rule.patterns.some((p) =>
      p.test(deliverableCorpus)
    );
    return !alreadyInDeliverables;
  });

  // 2. Check direct overlap with the project's explicit Exclusions
  const messageTokens = new Set(tokenizeKeywords(trimmed));
  const matchedExclusions = exclusions.filter((ex) => {
    const exTokens = tokenizeKeywords(`${ex.title} ${ex.description}`);
    const overlap = exTokens.filter((t) => messageTokens.has(t));
    return overlap.length >= 2 || (overlap.length === 1 && ex.title.toLowerCase().includes(overlap[0]));
  });

  const isAdditiveAsk = ADDITIVE_ASK_PATTERNS.some((p) => p.test(trimmed));
  const isCasualOrStatus =
    CASUAL_OR_STATUS_PATTERNS.some((p) => p.test(trimmed)) &&
    matchedRules.length === 0 &&
    matchedExclusions.length === 0 &&
    !isAdditiveAsk;

  // Check if message clearly asks about an already included deliverable
  const matchedDeliverables = deliverables.filter((del) => {
    const delTokens = tokenizeKeywords(`${del.title} ${del.description}`);
    const overlap = delTokens.filter((t) => messageTokens.has(t));
    return overlap.length >= 2;
  });

  if (isCasualOrStatus || (trimmed.length < 22 && matchedRules.length === 0 && matchedExclusions.length === 0)) {
    return {
      is_scope_creep: false,
      confidence_score: 94,
      contract_gap_reasoning:
        matchedDeliverables.length > 0
          ? `In-Scope Communication: Message relates to agreed deliverable "${matchedDeliverables[0].title}" or routine project status. No Change Order required.`
          : "In-Scope Communication: Casual greeting, acknowledgment, or routine status check-in with no unagreed scope additions.",
      estimated_hours: 0,
      calculated_cost: 0,
      suggested_reply: "",
      engine: "local-heuristic",
    };
  }

  // Flag scope creep if matched rules, matched explicit exclusions, or additive ask outside deliverables
  if (
    matchedRules.length > 0 ||
    matchedExclusions.length > 0 ||
    (isAdditiveAsk && matchedDeliverables.length === 0)
  ) {
    const rawHours =
      matchedRules.length > 0
        ? matchedRules.reduce((sum, r) => sum + r.baseHours, 0)
        : matchedExclusions.length > 0
          ? matchedExclusions.length * 8
          : 6;

    const estimatedHours = roundCurrency(Math.min(80, Math.max(2, rawHours)));
    const calculatedCost = roundCurrency(estimatedHours * project.hourly_rate);

    const featureList =
      matchedRules.length > 0
        ? matchedRules.map((r) => r.label).join(" + ")
        : matchedExclusions.length > 0
          ? matchedExclusions.map((e) => e.title).join(" + ")
          : "Requested feature addition";

    const exclusionCitation =
      matchedExclusions.length > 0
        ? `Directly conflicts with SOW Explicit Exclusion: "${matchedExclusions[0].title}" (${matchedExclusions[0].description}).`
        : revisionItem && /revision|redesign|overhaul/i.test(trimmed)
          ? `Exceeds agreed SOW Revision Policy: "${revisionItem.description}".`
          : `Not included in the ${deliverables.length} contracted deliverables for "${project.name}". Requested work (${featureList}) introduces unbudgeted engineering and QA scope.`;

    const confidence =
      matchedExclusions.length > 0 && matchedRules.length > 0
        ? 97
        : matchedExclusions.length > 0 || matchedRules.length > 0
          ? 92
          : 82;

    const firstName = senderName?.split(/\s+/)[0] || "there";
    const suggestedReply = [
      `Hi ${firstName}! Thanks for sharing that idea — adding ${featureList.toLowerCase()} would be a great enhancement for ${project.client_name}.`,
      `I checked our signed Statement of Work for ${project.name}, and ${
        matchedExclusions.length > 0
          ? `"${matchedExclusions[0].title}" is currently listed outside our Phase 1 exclusions`
          : `this falls outside our agreed Phase 1 deliverables`
      }.`,
      `We'd be glad to build this cleanly via a quick Change Order: I estimate roughly ${estimatedHours} hours at our agreed ${formatCurrency(project.hourly_rate)}/hr rate (${formatCurrency(calculatedCost)} total).`,
      `Would you like me to send over the Change Order so we can slot it in without impacting our core launch milestones?`,
    ].join(" ");

    return {
      is_scope_creep: true,
      confidence_score: confidence,
      contract_gap_reasoning: exclusionCitation,
      estimated_hours: estimatedHours,
      calculated_cost: calculatedCost,
      suggested_reply: suggestedReply,
      engine: "local-heuristic",
    };
  }

  return {
    is_scope_creep: false,
    confidence_score: 86,
    contract_gap_reasoning:
      matchedDeliverables.length > 0
        ? `In-Scope Request: Aligns with contracted deliverable "${matchedDeliverables[0].title}". Covered under the signed SOW.`
        : "In-Scope Communication: No explicit exclusion violated and no clear out-of-scope feature addition detected.",
    estimated_hours: 0,
    calculated_cost: 0,
    suggested_reply: "",
    engine: "local-heuristic",
  };
}

export async function analyzeClientMessage(params: {
  project: Project;
  scopeItems: ScopeItem[];
  message: string;
  senderName?: string;
}): Promise<ScopeAnalysisResult> {
  const { project, scopeItems, message, senderName } = params;
  const { model, mode } = resolveLanguageModel();

  if (model) {
    try {
      const deliverables = scopeItems
        .filter((s) => s.category === "deliverable")
        .map((s) => `- ${s.title}: ${s.description}`)
        .join("\n");

      const exclusions = scopeItems
        .filter((s) => s.category === "exclusion")
        .map((s) => `- ${s.title}: ${s.description}`)
        .join("\n");

      const revisionLimits = scopeItems
        .filter((s) => s.category === "revision_limit")
        .map((s) => `- ${s.title}: ${s.description}`)
        .join("\n");

      const timeline = scopeItems
        .filter((s) => s.category === "timeline")
        .map((s) => `- ${s.title}: ${s.description}`)
        .join("\n");

      const { object } = await generateObject({
        model,
        schema: ScopeAnalysisSchema,
        temperature: 0.15,
        system: [
          "You are a senior technical project manager and contract governance analyst protecting a software agency from unbilled scope creep while preserving warm client relationships.",
          "Compare the incoming client message strictly against the project's signed Statement of Work (Included Deliverables, Explicit Exclusions, Revision Limits, and Timeline).",
          "Rules:",
          "1. Ignore casual greetings, thank-yous, clarifications on existing deliverables, or routine status check-ins (set is_scope_creep: false, estimated_hours: 0, suggested_reply: '').",
          "2. Flag new feature requests, third-party integrations, payment wallets, unagreed design overhauls, theme changes, mobile apps, or extra revisions outside the SOW (set is_scope_creep: true).",
          "3. Cite the EXACT SOW deliverable boundary or explicit exclusion in contract_gap_reasoning.",
          "4. Estimate realistic engineering/design hours for a mid-senior developer (estimated_hours).",
          `5. For suggested_reply, draft a warm, collaborative, non-confrontational message acknowledging the client's idea, citing the exact SOW boundary, and proposing a Change Order using the project's hourly rate of $${project.hourly_rate}/hr (cost = estimated_hours * ${project.hourly_rate}).`,
        ].join("\n"),
        prompt: [
          `PROJECT: ${project.name}`,
          `CLIENT: ${project.client_name}`,
          `HOURLY CHANGE-ORDER RATE: $${project.hourly_rate}/hr`,
          "",
          "INCLUDED DELIVERABLES:",
          deliverables || "- None specified",
          "",
          "EXPLICIT EXCLUSIONS:",
          exclusions || "- None specified",
          "",
          "REVISION LIMITS:",
          revisionLimits || "- Standard 2 rounds",
          "",
          "TIMELINE:",
          timeline || "- Per SOW",
          "",
          `INCOMING CLIENT MESSAGE (from ${senderName || "Client"}):`,
          `"${message}"`,
        ].join("\n"),
      });

      const hours = object.is_scope_creep
        ? roundCurrency(Math.max(0.5, object.estimated_hours))
        : 0;
      const cost = object.is_scope_creep
        ? roundCurrency(hours * project.hourly_rate)
        : 0;

      return {
        is_scope_creep: object.is_scope_creep,
        confidence_score: Math.round(
          Math.min(100, Math.max(0, object.confidence_score))
        ),
        contract_gap_reasoning: object.contract_gap_reasoning,
        estimated_hours: hours,
        calculated_cost: cost,
        suggested_reply: object.is_scope_creep ? object.suggested_reply : "",
        engine: mode,
      };
    } catch (err) {
      console.error("[TraceContract] LLM scope analysis failed, using local fallback:", err);
    }
  }

  return analyzeMessageLocally(project, scopeItems, message, senderName);
}
