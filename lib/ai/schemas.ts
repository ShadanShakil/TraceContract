import { z } from "zod";

export const ScopeDraftItemSchema = z.object({
  title: z
    .string()
    .min(2)
    .max(140)
    .describe("Concise label for this deliverable or explicit exclusion."),
  description: z
    .string()
    .min(4)
    .max(600)
    .describe("Specific contractual boundary details from the SOW."),
});

export const ParsedContractSchema = z.object({
  deliverables: z
    .array(ScopeDraftItemSchema)
    .min(1)
    .describe("Concrete features, pages, and milestones explicitly included in scope."),
  exclusions: z
    .array(ScopeDraftItemSchema)
    .describe("Features, integrations, platforms, or work explicitly excluded or out of scope."),
  revision_limit: z
    .string()
    .describe("Clear summary of included revision rounds and overage billing terms."),
  timeline_summary: z
    .string()
    .describe("Concise summary of project duration, milestones, and launch schedule."),
  suggested_project_name: z
    .string()
    .optional()
    .describe("Inferred project title from the SOW if present."),
  suggested_client_name: z
    .string()
    .optional()
    .describe("Inferred client company name from the SOW if present."),
  suggested_hourly_rate: z
    .number()
    .positive()
    .optional()
    .describe("Inferred hourly change-order rate in USD if explicitly stated in the SOW."),
});

export const ScopeAnalysisSchema = z.object({
  is_scope_creep: z
    .boolean()
    .describe(
      "True ONLY if the message asks for a new feature, integration, design overhaul, unagreed work, or extra revision outside the SOW. False for greetings, thank-yous, status updates, or in-scope requests."
    ),
  confidence_score: z
    .number()
    .int()
    .min(0)
    .max(100)
    .describe("Confidence percentage (0-100) in this scope determination."),
  contract_gap_reasoning: z
    .string()
    .min(10)
    .describe(
      "Exact contractual rationale citing the specific deliverable boundary, exclusion, or revision limit from the SOW."
    ),
  estimated_hours: z
    .number()
    .min(0)
    .max(500)
    .describe(
      "Realistic engineering/design hours for a mid-senior developer to fulfill the out-of-scope ask. Must be 0 if is_scope_creep is false."
    ),
  suggested_reply: z
    .string()
    .describe(
      "Warm, collaborative, non-confrontational Change-Order response citing the SOW boundary, hour estimate, and dollar cost. Empty string if is_scope_creep is false."
    ),
});

export const AnalyzeMessageRequestSchema = z.object({
  projectId: z.string().min(1, "projectId is required"),
  message: z.string().trim().min(2, "Message cannot be empty").max(4000),
  senderName: z.string().trim().max(120).optional(),
  source: z.enum(["slack", "simulator"]).optional().default("simulator"),
});

export const CreateProjectRequestSchema = z.object({
  name: z.string().trim().min(2, "Project name is required").max(160),
  clientName: z.string().trim().min(2, "Client name is required").max(160),
  hourlyRate: z.coerce.number().min(1, "Hourly rate must be positive").max(5000),
  slackChannelId: z.string().trim().max(64).optional().nullable(),
  rawSowText: z.string().trim().min(20, "SOW text is too short"),
  deliverables: z.array(ScopeDraftItemSchema).min(1, "Add at least one deliverable"),
  exclusions: z.array(ScopeDraftItemSchema).default([]),
  revisionLimit: z.string().trim().default("2 rounds of revisions included."),
  timelineSummary: z.string().trim().default("Per agreed milestone schedule."),
});

export const UpdateAlertRequestSchema = z.object({
  estimated_hours: z.coerce.number().min(0).max(1000).optional(),
  suggested_reply: z.string().max(4000).optional(),
  status: z
    .enum(["pending", "approved_billed", "waived_free", "dismissed"])
    .optional(),
});

export const UpdateProjectRequestSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  client_name: z.string().trim().min(2).max(160).optional(),
  hourly_rate: z.coerce.number().min(1).max(5000).optional(),
  slack_channel_id: z.string().trim().max(64).nullable().optional(),
  status: z.enum(["active", "completed"]).optional(),
});
