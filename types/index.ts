export type ProjectStatus = "active" | "completed";

export type ScopeCategory =
  | "deliverable"
  | "exclusion"
  | "timeline"
  | "revision_limit";

export type AlertSource = "slack" | "simulator";

export type AlertStatus =
  | "pending"
  | "approved_billed"
  | "waived_free"
  | "dismissed";

export interface Project {
  id: string;
  name: string;
  client_name: string;
  hourly_rate: number;
  slack_channel_id: string | null;
  raw_sow_text: string | null;
  status: ProjectStatus;
  created_at: string;
}

export interface ScopeItem {
  id: string;
  project_id: string;
  category: ScopeCategory;
  title: string;
  description: string;
  created_at: string;
}

export interface ScopeAlert {
  id: string;
  project_id: string;
  source: AlertSource;
  sender_name: string | null;
  client_message: string;
  is_scope_creep: boolean;
  confidence_score: number;
  contract_gap_reasoning: string | null;
  estimated_hours: number;
  calculated_cost: number;
  suggested_reply: string | null;
  status: AlertStatus;
  created_at: string;
}

export interface ParsedScopeDraftItem {
  title: string;
  description: string;
}

export interface ParsedContractResult {
  deliverables: ParsedScopeDraftItem[];
  exclusions: ParsedScopeDraftItem[];
  revision_limit: string;
  timeline_summary: string;
  suggested_project_name?: string;
  suggested_client_name?: string;
  suggested_hourly_rate?: number;
}

export interface ProjectWithDetails extends Project {
  scope_items: ScopeItem[];
  scope_alerts: ScopeAlert[];
}

export interface ProjectSummary extends Project {
  deliverable_count: number;
  exclusion_count: number;
  total_messages: number;
  scope_creep_count: number;
  pending_alerts_count: number;
  protected_revenue: number;
  billed_revenue: number;
}

export interface DashboardKPIs {
  protected_revenue: number;
  billed_revenue: number;
  pending_alerts_count: number;
  active_projects_count: number;
  average_scope_creep_rate: number;
  total_analyzed_messages: number;
  total_scope_creep_flags: number;
}

export interface AnalyzeMessagePayload {
  projectId: string;
  message: string;
  senderName?: string;
  source?: AlertSource;
}

export interface UpdateAlertPayload {
  estimated_hours?: number;
  suggested_reply?: string;
  status?: AlertStatus;
}

export interface CreateProjectInput {
  name: string;
  client_name: string;
  hourly_rate: number;
  slack_channel_id?: string | null;
  raw_sow_text: string;
  deliverables: ParsedScopeDraftItem[];
  exclusions: ParsedScopeDraftItem[];
  revision_limit: string;
  timeline_summary: string;
}

export type StorageMode = "supabase" | "local";
export type AIEngineMode = "openai" | "groq" | "local-heuristic";

export interface SystemHealthInfo {
  storageMode: StorageMode;
  aiMode: AIEngineMode;
  slackConfigured: boolean;
}
