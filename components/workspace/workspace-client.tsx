"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  DollarSign,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AlertFeedPanel } from "@/components/workspace/alert-feed-panel";
import { ChatSimulatorPanel } from "@/components/workspace/chat-simulator-panel";
import { ContractTruthPanel } from "@/components/workspace/contract-truth-panel";
import { formatCurrency, roundCurrency } from "@/lib/utils";
import type { Project, ProjectWithDetails, ScopeAlert } from "@/types";

interface WorkspaceClientProps {
  initialProject: ProjectWithDetails;
}

export function WorkspaceClient({ initialProject }: WorkspaceClientProps) {
  const [project, setProject] = React.useState<Project>({
    id: initialProject.id,
    name: initialProject.name,
    client_name: initialProject.client_name,
    hourly_rate: initialProject.hourly_rate,
    slack_channel_id: initialProject.slack_channel_id,
    raw_sow_text: initialProject.raw_sow_text,
    status: initialProject.status,
    created_at: initialProject.created_at,
  });

  const [alerts, setAlerts] = React.useState<ScopeAlert[]>(
    initialProject.scope_alerts
  );

  function handleAlertCreated(newAlert: ScopeAlert) {
    setAlerts((prev) => [newAlert, ...prev]);
  }

  function handleAlertUpdated(updatedAlert: ScopeAlert) {
    setAlerts((prev) =>
      prev.map((a) => (a.id === updatedAlert.id ? updatedAlert : a))
    );
  }

  function handleProjectUpdated(updatedProject: Project) {
    setProject(updatedProject);
  }

  const creepAlerts = alerts.filter((a) => a.is_scope_creep);
  const pendingCount = creepAlerts.filter((a) => a.status === "pending").length;
  const protectedRevenue = roundCurrency(
    creepAlerts
      .filter((a) => a.status === "pending" || a.status === "approved_billed")
      .reduce((sum, a) => sum + a.calculated_cost, 0)
  );
  const billedRevenue = roundCurrency(
    creepAlerts
      .filter((a) => a.status === "approved_billed")
      .reduce((sum, a) => sum + a.calculated_cost, 0)
  );
  const creepRate =
    alerts.length > 0
      ? Math.round((creepAlerts.length / alerts.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Workspace Header Bar */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Projects
          </Link>

          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {project.name}
            </h1>
            <Badge
              variant={project.status === "active" ? "emerald" : "secondary"}
            >
              {project.status === "active" ? "Watchdog Active" : "Completed"}
            </Badge>
          </div>

          <p className="mt-1 text-xs text-slate-500">
            Client:{" "}
            <span className="font-semibold text-slate-700">
              {project.client_name}
            </span>{" "}
            &bull; Billing Rate:{" "}
            <span className="font-semibold text-slate-700">
              {formatCurrency(project.hourly_rate)}/hr
            </span>
          </p>
        </div>

        {/* Live Workspace Metrics */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/50 px-3.5 py-2.5">
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
              <DollarSign className="h-3 w-3" />
              Protected
            </div>
            <p className="mt-0.5 text-lg font-bold text-emerald-700">
              {formatCurrency(protectedRevenue)}
            </p>
            <p className="text-[10px] text-emerald-700/80">
              {formatCurrency(billedRevenue)} billed
            </p>
          </div>

          <div className="rounded-lg border border-amber-200/80 bg-amber-50/50 px-3.5 py-2.5">
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-amber-800">
              <AlertTriangle className="h-3 w-3" />
              Pending
            </div>
            <p className="mt-0.5 text-lg font-bold text-amber-800">
              {pendingCount}
            </p>
            <p className="text-[10px] text-amber-700/80">awaiting action</p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <TrendingUp className="h-3 w-3" />
              Creep Rate
            </div>
            <p className="mt-0.5 text-lg font-bold text-slate-900">
              {creepRate}%
            </p>
            <p className="text-[10px] text-slate-500">
              {creepAlerts.length}/{alerts.length} msgs
            </p>
          </div>
        </div>
      </div>

      {/* 3-Column Governance Workspace */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Panel: Contract Truth Source */}
        <aside className="lg:col-span-3">
          <ContractTruthPanel
            project={project}
            scopeItems={initialProject.scope_items}
            onProjectUpdated={handleProjectUpdated}
          />
        </aside>

        {/* Center Panel: Scope-Creep Alert Feed */}
        <section className="lg:col-span-5">
          <AlertFeedPanel
            alerts={alerts}
            hourlyRate={project.hourly_rate}
            onAlertUpdated={handleAlertUpdated}
          />
        </section>

        {/* Right Panel: Live Client Chat Simulator */}
        <aside className="lg:col-span-4">
          <ChatSimulatorPanel
            project={project}
            alerts={alerts}
            onAlertCreated={handleAlertCreated}
          />
        </aside>
      </div>
    </div>
  );
}
