import crypto from "node:crypto";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/db/supabase";
import { getLocalSnapshot, mutateLocalSnapshot } from "@/lib/db/local-store";
import { roundCurrency } from "@/lib/utils";
import type {
  AlertSource,
  AlertStatus,
  CreateProjectInput,
  DashboardKPIs,
  Project,
  ProjectStatus,
  ProjectSummary,
  ProjectWithDetails,
  ScopeAlert,
  ScopeItem,
  StorageMode,
  UpdateAlertPayload,
} from "@/types";

export function getStorageMode(): StorageMode {
  return isSupabaseConfigured() ? "supabase" : "local";
}

function normalizeProject(row: Record<string, unknown>): Project {
  return {
    id: String(row.id),
    name: String(row.name),
    client_name: String(row.client_name),
    hourly_rate: Number(row.hourly_rate ?? 50),
    slack_channel_id: row.slack_channel_id ? String(row.slack_channel_id) : null,
    raw_sow_text: row.raw_sow_text ? String(row.raw_sow_text) : null,
    status: (row.status === "completed" ? "completed" : "active") as ProjectStatus,
    created_at: String(row.created_at),
  };
}

function normalizeScopeItem(row: Record<string, unknown>): ScopeItem {
  return {
    id: String(row.id),
    project_id: String(row.project_id),
    category: row.category as ScopeItem["category"],
    title: String(row.title),
    description: String(row.description),
    created_at: String(row.created_at),
  };
}

function normalizeAlert(row: Record<string, unknown>): ScopeAlert {
  return {
    id: String(row.id),
    project_id: String(row.project_id),
    source: (row.source === "slack" ? "slack" : "simulator") as AlertSource,
    sender_name: row.sender_name ? String(row.sender_name) : null,
    client_message: String(row.client_message),
    is_scope_creep: Boolean(row.is_scope_creep),
    confidence_score: Number(row.confidence_score ?? 0),
    contract_gap_reasoning: row.contract_gap_reasoning
      ? String(row.contract_gap_reasoning)
      : null,
    estimated_hours: Number(row.estimated_hours ?? 0),
    calculated_cost: Number(row.calculated_cost ?? 0),
    suggested_reply: row.suggested_reply ? String(row.suggested_reply) : null,
    status: (row.status as AlertStatus) ?? "pending",
    created_at: String(row.created_at),
  };
}

export async function listProjects(): Promise<Project[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(`Supabase listProjects failed: ${error.message}`);
    return (data ?? []).map((row) =>
      normalizeProject(row as Record<string, unknown>)
    );
  }

  const snapshot = getLocalSnapshot();
  return [...snapshot.projects].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function getProjectById(
  projectId: string
): Promise<ProjectWithDetails | null> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data: projectRow, error: projectError } = await supabase
      .from("projects")
      .select("*")
      .eq("id", projectId)
      .maybeSingle();

    if (projectError) {
      throw new Error(`Supabase getProjectById failed: ${projectError.message}`);
    }
    if (!projectRow) return null;

    const [{ data: scopeRows, error: scopeError }, { data: alertRows, error: alertError }] =
      await Promise.all([
        supabase
          .from("scope_items")
          .select("*")
          .eq("project_id", projectId)
          .order("created_at", { ascending: true }),
        supabase
          .from("scope_alerts")
          .select("*")
          .eq("project_id", projectId)
          .order("created_at", { ascending: false }),
      ]);

    if (scopeError) {
      throw new Error(`Supabase listScopeItems failed: ${scopeError.message}`);
    }
    if (alertError) {
      throw new Error(`Supabase listAlerts failed: ${alertError.message}`);
    }

    return {
      ...normalizeProject(projectRow as Record<string, unknown>),
      scope_items: (scopeRows ?? []).map((r) =>
        normalizeScopeItem(r as Record<string, unknown>)
      ),
      scope_alerts: (alertRows ?? []).map((r) =>
        normalizeAlert(r as Record<string, unknown>)
      ),
    };
  }

  const snapshot = getLocalSnapshot();
  const project = snapshot.projects.find((p) => p.id === projectId);
  if (!project) return null;

  const scope_items = snapshot.scope_items.filter(
    (item) => item.project_id === projectId
  );
  const scope_alerts = snapshot.scope_alerts
    .filter((alert) => alert.project_id === projectId)
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

  return {
    ...project,
    scope_items,
    scope_alerts,
  };
}

export async function getProjectBySlackChannelId(
  channelId: string
): Promise<ProjectWithDetails | null> {
  const normalizedChannel = channelId.trim();
  if (!normalizedChannel) return null;

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data: projectRow, error } = await supabase
      .from("projects")
      .select("id")
      .eq("slack_channel_id", normalizedChannel)
      .maybeSingle();

    if (error) {
      throw new Error(
        `Supabase getProjectBySlackChannelId failed: ${error.message}`
      );
    }
    if (!projectRow) return null;
    return getProjectById(String(projectRow.id));
  }

  const snapshot = getLocalSnapshot();
  const project = snapshot.projects.find(
    (p) => p.slack_channel_id?.toLowerCase() === normalizedChannel.toLowerCase()
  );
  if (!project) return null;
  return getProjectById(project.id);
}

export async function createProjectWithScope(
  input: CreateProjectInput
): Promise<ProjectWithDetails> {
  const now = new Date().toISOString();
  const cleanChannel = input.slack_channel_id?.trim() || null;

  const scopeDrafts: Array<Omit<ScopeItem, "id" | "project_id" | "created_at">> = [
    ...input.deliverables
      .filter((d) => d.title.trim().length > 0)
      .map((d) => ({
        category: "deliverable" as const,
        title: d.title.trim(),
        description: d.description.trim() || d.title.trim(),
      })),
    ...input.exclusions
      .filter((e) => e.title.trim().length > 0)
      .map((e) => ({
        category: "exclusion" as const,
        title: e.title.trim(),
        description: e.description.trim() || e.title.trim(),
      })),
  ];

  if (input.revision_limit.trim()) {
    scopeDrafts.push({
      category: "revision_limit",
      title: "Revision Policy",
      description: input.revision_limit.trim(),
    });
  }

  if (input.timeline_summary.trim()) {
    scopeDrafts.push({
      category: "timeline",
      title: "Delivery Timeline",
      description: input.timeline_summary.trim(),
    });
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data: projectRow, error: projectError } = await supabase
      .from("projects")
      .insert({
        name: input.name.trim(),
        client_name: input.client_name.trim(),
        hourly_rate: roundCurrency(Number(input.hourly_rate) || 50),
        slack_channel_id: cleanChannel,
        raw_sow_text: input.raw_sow_text,
        status: "active",
      })
      .select("*")
      .single();

    if (projectError || !projectRow) {
      throw new Error(
        `Supabase createProject failed: ${projectError?.message ?? "No row returned"}`
      );
    }

    const project = normalizeProject(projectRow as Record<string, unknown>);
    let createdItems: ScopeItem[] = [];

    if (scopeDrafts.length > 0) {
      const { data: itemRows, error: itemError } = await supabase
        .from("scope_items")
        .insert(
          scopeDrafts.map((item) => ({
            project_id: project.id,
            category: item.category,
            title: item.title,
            description: item.description,
          }))
        )
        .select("*");

      if (itemError) {
        throw new Error(`Supabase createScopeItems failed: ${itemError.message}`);
      }
      createdItems = (itemRows ?? []).map((r) =>
        normalizeScopeItem(r as Record<string, unknown>)
      );
    }

    return {
      ...project,
      scope_items: createdItems,
      scope_alerts: [],
    };
  }

  return mutateLocalSnapshot((snapshot) => {
    if (
      cleanChannel &&
      snapshot.projects.some(
        (p) => p.slack_channel_id?.toLowerCase() === cleanChannel.toLowerCase()
      )
    ) {
      throw new Error(
        `Slack channel "${cleanChannel}" is already bound to another project.`
      );
    }

    const projectId = crypto.randomUUID();
    const project: Project = {
      id: projectId,
      name: input.name.trim(),
      client_name: input.client_name.trim(),
      hourly_rate: roundCurrency(Number(input.hourly_rate) || 50),
      slack_channel_id: cleanChannel,
      raw_sow_text: input.raw_sow_text,
      status: "active",
      created_at: now,
    };

    const scope_items: ScopeItem[] = scopeDrafts.map((item) => ({
      id: crypto.randomUUID(),
      project_id: projectId,
      category: item.category,
      title: item.title,
      description: item.description,
      created_at: now,
    }));

    snapshot.projects.unshift(project);
    snapshot.scope_items.push(...scope_items);

    return {
      ...project,
      scope_items,
      scope_alerts: [],
    };
  });
}

export async function updateProject(
  projectId: string,
  updates: Partial<
    Pick<Project, "name" | "client_name" | "hourly_rate" | "slack_channel_id" | "status">
  >
): Promise<Project | null> {
  const cleanUpdates: Record<string, unknown> = {};
  if (updates.name !== undefined) cleanUpdates.name = updates.name.trim();
  if (updates.client_name !== undefined) {
    cleanUpdates.client_name = updates.client_name.trim();
  }
  if (updates.hourly_rate !== undefined) {
    cleanUpdates.hourly_rate = roundCurrency(Math.max(0, Number(updates.hourly_rate)));
  }
  if (updates.slack_channel_id !== undefined) {
    cleanUpdates.slack_channel_id = updates.slack_channel_id?.trim() || null;
  }
  if (updates.status !== undefined) cleanUpdates.status = updates.status;

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("projects")
      .update(cleanUpdates)
      .eq("id", projectId)
      .select("*")
      .maybeSingle();

    if (error) throw new Error(`Supabase updateProject failed: ${error.message}`);
    return data ? normalizeProject(data as Record<string, unknown>) : null;
  }

  return mutateLocalSnapshot((snapshot) => {
    const index = snapshot.projects.findIndex((p) => p.id === projectId);
    if (index === -1) return null;

    const nextChannel = cleanUpdates.slack_channel_id as string | null | undefined;
    if (
      nextChannel &&
      snapshot.projects.some(
        (p) =>
          p.id !== projectId &&
          p.slack_channel_id?.toLowerCase() === nextChannel.toLowerCase()
      )
    ) {
      throw new Error(
        `Slack channel "${nextChannel}" is already bound to another project.`
      );
    }

    const updated: Project = {
      ...snapshot.projects[index],
      ...(cleanUpdates as Partial<Project>),
    };
    snapshot.projects[index] = updated;
    return updated;
  });
}

export async function deleteProject(projectId: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.from("projects").delete().eq("id", projectId);
    if (error) throw new Error(`Supabase deleteProject failed: ${error.message}`);
    return true;
  }

  return mutateLocalSnapshot((snapshot) => {
    const before = snapshot.projects.length;
    snapshot.projects = snapshot.projects.filter((p) => p.id !== projectId);
    snapshot.scope_items = snapshot.scope_items.filter(
      (i) => i.project_id !== projectId
    );
    snapshot.scope_alerts = snapshot.scope_alerts.filter(
      (a) => a.project_id !== projectId
    );
    return snapshot.projects.length < before;
  });
}

export async function createScopeAlert(
  alertInput: Omit<ScopeAlert, "id" | "created_at">
): Promise<ScopeAlert> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("scope_alerts")
      .insert({
        project_id: alertInput.project_id,
        source: alertInput.source,
        sender_name: alertInput.sender_name,
        client_message: alertInput.client_message,
        is_scope_creep: alertInput.is_scope_creep,
        confidence_score: Math.round(
          Math.min(100, Math.max(0, alertInput.confidence_score))
        ),
        contract_gap_reasoning: alertInput.contract_gap_reasoning,
        estimated_hours: roundCurrency(Math.max(0, alertInput.estimated_hours)),
        calculated_cost: roundCurrency(Math.max(0, alertInput.calculated_cost)),
        suggested_reply: alertInput.suggested_reply,
        status: alertInput.status,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(
        `Supabase createScopeAlert failed: ${error?.message ?? "No row returned"}`
      );
    }
    return normalizeAlert(data as Record<string, unknown>);
  }

  return mutateLocalSnapshot((snapshot) => {
    const alert: ScopeAlert = {
      ...alertInput,
      id: crypto.randomUUID(),
      confidence_score: Math.round(
        Math.min(100, Math.max(0, alertInput.confidence_score))
      ),
      estimated_hours: roundCurrency(Math.max(0, alertInput.estimated_hours)),
      calculated_cost: roundCurrency(Math.max(0, alertInput.calculated_cost)),
      created_at: new Date().toISOString(),
    };
    snapshot.scope_alerts.unshift(alert);
    return alert;
  });
}

export async function updateScopeAlert(
  alertId: string,
  payload: UpdateAlertPayload
): Promise<ScopeAlert | null> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data: existing, error: fetchError } = await supabase
      .from("scope_alerts")
      .select("*, projects(hourly_rate)")
      .eq("id", alertId)
      .maybeSingle();

    if (fetchError) {
      throw new Error(`Supabase fetchAlert failed: ${fetchError.message}`);
    }
    if (!existing) return null;

    const updates: Record<string, unknown> = {};
    if (payload.estimated_hours !== undefined) {
      const hours = roundCurrency(Math.max(0, Number(payload.estimated_hours)));
      const projectMeta = existing.projects as { hourly_rate?: number } | null;
      const rate = Number(projectMeta?.hourly_rate ?? 50);
      updates.estimated_hours = hours;
      updates.calculated_cost = roundCurrency(hours * rate);
    }
    if (payload.suggested_reply !== undefined) {
      updates.suggested_reply = payload.suggested_reply;
    }
    if (payload.status !== undefined) {
      updates.status = payload.status;
    }

    const { data: updatedRow, error: updateError } = await supabase
      .from("scope_alerts")
      .update(updates)
      .eq("id", alertId)
      .select("*")
      .single();

    if (updateError || !updatedRow) {
      throw new Error(
        `Supabase updateScopeAlert failed: ${updateError?.message ?? "Update failed"}`
      );
    }

    return normalizeAlert(updatedRow as Record<string, unknown>);
  }

  return mutateLocalSnapshot((snapshot) => {
    const index = snapshot.scope_alerts.findIndex((a) => a.id === alertId);
    if (index === -1) return null;

    const current = snapshot.scope_alerts[index];
    const project = snapshot.projects.find((p) => p.id === current.project_id);
    const rate = project?.hourly_rate ?? 50;

    let nextHours = current.estimated_hours;
    let nextCost = current.calculated_cost;

    if (payload.estimated_hours !== undefined) {
      nextHours = roundCurrency(Math.max(0, Number(payload.estimated_hours)));
      nextCost = roundCurrency(nextHours * rate);
    }

    const updated: ScopeAlert = {
      ...current,
      estimated_hours: nextHours,
      calculated_cost: nextCost,
      suggested_reply:
        payload.suggested_reply !== undefined
          ? payload.suggested_reply
          : current.suggested_reply,
      status: payload.status !== undefined ? payload.status : current.status,
    };

    snapshot.scope_alerts[index] = updated;
    return updated;
  });
}

export async function getDashboardOverview(): Promise<{
  kpis: DashboardKPIs;
  projects: ProjectSummary[];
  recentAlerts: Array<ScopeAlert & { project_name: string; client_name: string }>;
}> {
  let projects: Project[] = [];
  let scopeItems: ScopeItem[] = [];
  let alerts: ScopeAlert[] = [];

  const supabase = getSupabaseClient();
  if (supabase) {
    const [
      { data: pRows, error: pErr },
      { data: sRows, error: sErr },
      { data: aRows, error: aErr },
    ] = await Promise.all([
      supabase.from("projects").select("*").order("created_at", { ascending: false }),
      supabase.from("scope_items").select("*"),
      supabase
        .from("scope_alerts")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    if (pErr) throw new Error(`Supabase dashboard projects failed: ${pErr.message}`);
    if (sErr) throw new Error(`Supabase dashboard scope_items failed: ${sErr.message}`);
    if (aErr) throw new Error(`Supabase dashboard alerts failed: ${aErr.message}`);

    projects = (pRows ?? []).map((r) => normalizeProject(r as Record<string, unknown>));
    scopeItems = (sRows ?? []).map((r) =>
      normalizeScopeItem(r as Record<string, unknown>)
    );
    alerts = (aRows ?? []).map((r) => normalizeAlert(r as Record<string, unknown>));
  } else {
    const snapshot = getLocalSnapshot();
    projects = [...snapshot.projects].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    scopeItems = snapshot.scope_items;
    alerts = [...snapshot.scope_alerts].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  const projectSummaries: ProjectSummary[] = projects.map((project) => {
    const pItems = scopeItems.filter((i) => i.project_id === project.id);
    const pAlerts = alerts.filter((a) => a.project_id === project.id);
    const creepAlerts = pAlerts.filter((a) => a.is_scope_creep);
    const pendingAlerts = creepAlerts.filter((a) => a.status === "pending");
    const protectedAlerts = creepAlerts.filter(
      (a) => a.status === "pending" || a.status === "approved_billed"
    );
    const billedAlerts = creepAlerts.filter((a) => a.status === "approved_billed");

    return {
      ...project,
      deliverable_count: pItems.filter((i) => i.category === "deliverable").length,
      exclusion_count: pItems.filter((i) => i.category === "exclusion").length,
      total_messages: pAlerts.length,
      scope_creep_count: creepAlerts.length,
      pending_alerts_count: pendingAlerts.length,
      protected_revenue: roundCurrency(
        protectedAlerts.reduce((sum, a) => sum + a.calculated_cost, 0)
      ),
      billed_revenue: roundCurrency(
        billedAlerts.reduce((sum, a) => sum + a.calculated_cost, 0)
      ),
    };
  });

  const allCreepAlerts = alerts.filter((a) => a.is_scope_creep);
  const protectedRevenue = roundCurrency(
    allCreepAlerts
      .filter((a) => a.status === "pending" || a.status === "approved_billed")
      .reduce((sum, a) => sum + a.calculated_cost, 0)
  );
  const billedRevenue = roundCurrency(
    allCreepAlerts
      .filter((a) => a.status === "approved_billed")
      .reduce((sum, a) => sum + a.calculated_cost, 0)
  );
  const pendingCount = allCreepAlerts.filter((a) => a.status === "pending").length;
  const activeProjectsCount = projects.filter((p) => p.status === "active").length;
  const avgCreepRate =
    alerts.length > 0
      ? Math.round((allCreepAlerts.length / alerts.length) * 100)
      : 0;

  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const recentAlerts = alerts
    .filter((a) => a.is_scope_creep)
    .slice(0, 6)
    .map((a) => {
      const p = projectMap.get(a.project_id);
      return {
        ...a,
        project_name: p?.name ?? "Unknown Project",
        client_name: p?.client_name ?? "Client",
      };
    });

  return {
    kpis: {
      protected_revenue: protectedRevenue,
      billed_revenue: billedRevenue,
      pending_alerts_count: pendingCount,
      active_projects_count: activeProjectsCount,
      average_scope_creep_rate: avgCreepRate,
      total_analyzed_messages: alerts.length,
      total_scope_creep_flags: allCreepAlerts.length,
    },
    projects: projectSummaries,
    recentAlerts,
  };
}

export interface AlertWithProject extends ScopeAlert {
  project_name: string;
  client_name: string;
  hourly_rate: number;
}

export async function listAllAlertsWithProject(): Promise<AlertWithProject[]> {
  let projects: Project[] = [];
  let alerts: ScopeAlert[] = [];

  const supabase = getSupabaseClient();
  if (supabase) {
    const [{ data: pRows, error: pErr }, { data: aRows, error: aErr }] =
      await Promise.all([
        supabase.from("projects").select("*"),
        supabase
          .from("scope_alerts")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

    if (pErr) throw new Error(`Supabase listAllAlerts projects failed: ${pErr.message}`);
    if (aErr) throw new Error(`Supabase listAllAlerts failed: ${aErr.message}`);

    projects = (pRows ?? []).map((r) => normalizeProject(r as Record<string, unknown>));
    alerts = (aRows ?? []).map((r) => normalizeAlert(r as Record<string, unknown>));
  } else {
    const snapshot = getLocalSnapshot();
    projects = snapshot.projects;
    alerts = [...snapshot.scope_alerts].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  const projectMap = new Map(projects.map((p) => [p.id, p]));
  return alerts.map((alert) => {
    const proj = projectMap.get(alert.project_id);
    return {
      ...alert,
      project_name: proj?.name ?? "Unknown Project",
      client_name: proj?.client_name ?? "Client",
      hourly_rate: proj?.hourly_rate ?? 60,
    };
  });
}

export async function listProjectsWithDetails(): Promise<ProjectWithDetails[]> {
  const projects = await listProjects();
  const detailed = await Promise.all(projects.map((p) => getProjectById(p.id)));
  return detailed.filter((p): p is ProjectWithDetails => p !== null);
}
