"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, FileText, ShieldAlert } from "lucide-react";
import { ScopeAlertCard } from "@/components/workspace/alert-feed-panel";
import { ChatSimulatorPanel } from "@/components/workspace/chat-simulator-panel";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, formatCurrency } from "@/lib/utils";
import type { ProjectWithDetails, ScopeAlert } from "@/types";

interface GlobalSimulatorClientProps {
  initialProjects: ProjectWithDetails[];
  initialSelectedId?: string;
}

export function GlobalSimulatorClient({
  initialProjects,
  initialSelectedId,
}: GlobalSimulatorClientProps) {
  const router = useRouter();
  const [projects, setProjects] =
    React.useState<ProjectWithDetails[]>(initialProjects);
  const [selectedId, setSelectedId] = React.useState<string>(
    initialSelectedId && initialProjects.some((p) => p.id === initialSelectedId)
      ? initialSelectedId
      : initialProjects[0]?.id ?? ""
  );
  const [latestAlertId, setLatestAlertId] = React.useState<string | null>(null);

  const selectedProject = React.useMemo(
    () => projects.find((p) => p.id === selectedId) ?? projects[0] ?? null,
    [projects, selectedId]
  );

  function handleAlertCreated(newAlert: ScopeAlert) {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === newAlert.project_id
          ? { ...p, scope_alerts: [newAlert, ...p.scope_alerts] }
          : p
      )
    );
    setLatestAlertId(newAlert.id);
    router.refresh();
  }

  function handleAlertUpdated(updatedAlert: ScopeAlert) {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === updatedAlert.project_id
          ? {
              ...p,
              scope_alerts: p.scope_alerts.map((a) =>
                a.id === updatedAlert.id ? updatedAlert : a
              ),
            }
          : p
      )
    );
    router.refresh();
  }

  if (!selectedProject) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-16 text-center">
          <p className="text-sm font-semibold text-slate-900">
            No projects available to simulate
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Ingest a Statement of Work first to test live scope-creep detection.
          </p>
          <Link
            href="/projects/new"
            className={cn(buttonVariants({ variant: "emerald", size: "sm" }), "mt-4")}
          >
            Ingest New SOW
          </Link>
        </CardContent>
      </Card>
    );
  }

  const deliverables = selectedProject.scope_items.filter(
    (i) => i.category === "deliverable"
  );
  const exclusions = selectedProject.scope_items.filter(
    (i) => i.category === "exclusion"
  );
  const featuredAlert =
    (latestAlertId
      ? selectedProject.scope_alerts.find((a) => a.id === latestAlertId)
      : null) ?? selectedProject.scope_alerts[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Project Switcher Bar */}
      {projects.length > 1 && (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <label
              htmlFor="sim-project-select"
              className="text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              Active Contract
            </label>
            <select
              id="sim-project-select"
              value={selectedProject.id}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setLatestAlertId(null);
              }}
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-900 focus:border-slate-400 focus:outline-none"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.client_name} &bull; {formatCurrency(p.hourly_rate)}/hr)
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/projects/${selectedProject.id}/contract`}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              <FileText className="h-3.5 w-3.5" />
              View SOW
            </Link>
            <Link
              href={`/projects/${selectedProject.id}`}
              className={cn(buttonVariants({ variant: "default", size: "sm" }))}
            >
              All Project Alerts
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Clean 2-Column Studio: Chat Simulator (Left) + Live Analysis Result & SOW Reference (Right) */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5">
          <ChatSimulatorPanel
            project={selectedProject}
            alerts={selectedProject.scope_alerts}
            onAlertCreated={handleAlertCreated}
          />
        </div>

        <div className="space-y-5 lg:col-span-7">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Latest AI Scope Determination
            </h2>
            <p className="text-xs text-slate-500">
              Send any message or click a preset on the left to watch live SOW
              analysis and Change-Order quoting.
            </p>
          </div>

          {featuredAlert ? (
            <ScopeAlertCard
              alert={featuredAlert}
              hourlyRate={selectedProject.hourly_rate}
              onAlertUpdated={handleAlertUpdated}
            />
          ) : (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center text-xs text-slate-500">
                No messages analyzed for this contract yet. Click one of the
                test prompts on the left to run a live analysis.
              </CardContent>
            </Card>
          )}

          {/* Compact SOW Reference Card */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">
                  Active SOW Guardrails ({selectedProject.name})
                </CardTitle>
                <Badge variant="outline">
                  {formatCurrency(selectedProject.hourly_rate)}/hr
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Included Deliverables ({deliverables.length})
                </p>
                <ul className="space-y-1 text-xs text-slate-600">
                  {deliverables.map((d) => (
                    <li
                      key={d.id}
                      className="rounded-md bg-emerald-50/50 px-2.5 py-1.5 border border-emerald-100"
                    >
                      {d.title}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-800">
                  <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
                  Explicit Exclusions ({exclusions.length})
                </p>
                <ul className="space-y-1 text-xs text-rose-900/90">
                  {exclusions.map((e) => (
                    <li
                      key={e.id}
                      className="rounded-md bg-rose-50/50 px-2.5 py-1.5 border border-rose-100"
                    >
                      {e.title}
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
