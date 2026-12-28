"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Filter } from "lucide-react";
import { ScopeAlertCard } from "@/components/workspace/alert-feed-panel";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { AlertWithProject } from "@/lib/db/repository";
import type { ScopeAlert } from "@/types";

type FilterTab = "all" | "pending" | "billed" | "waived" | "in_scope";

interface GlobalAlertsClientProps {
  initialAlerts: AlertWithProject[];
}

export function GlobalAlertsClient({ initialAlerts }: GlobalAlertsClientProps) {
  const router = useRouter();
  const [alerts, setAlerts] = React.useState<AlertWithProject[]>(initialAlerts);
  const [tab, setTab] = React.useState<FilterTab>("all");
  const [selectedProjectId, setSelectedProjectId] = React.useState<string>("all");

  const uniqueProjects = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const a of alerts) {
      map.set(a.project_id, a.project_name);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [alerts]);

  function handleAlertUpdated(updated: ScopeAlert) {
    setAlerts((prev) =>
      prev.map((a) => (a.id === updated.id ? { ...a, ...updated } : a))
    );
    router.refresh();
  }

  const projectScoped = React.useMemo(
    () =>
      selectedProjectId === "all"
        ? alerts
        : alerts.filter((a) => a.project_id === selectedProjectId),
    [alerts, selectedProjectId]
  );

  const filtered = React.useMemo(() => {
    switch (tab) {
      case "pending":
        return projectScoped.filter(
          (a) => a.is_scope_creep && a.status === "pending"
        );
      case "billed":
        return projectScoped.filter(
          (a) => a.is_scope_creep && a.status === "approved_billed"
        );
      case "waived":
        return projectScoped.filter(
          (a) => a.is_scope_creep && a.status === "waived_free"
        );
      case "in_scope":
        return projectScoped.filter((a) => !a.is_scope_creep);
      default:
        return projectScoped;
    }
  }, [projectScoped, tab]);

  const tabs: Array<{ key: FilterTab; label: string; count: number }> = [
    { key: "all", label: "All", count: projectScoped.length },
    {
      key: "pending",
      label: "Pending",
      count: projectScoped.filter(
        (a) => a.is_scope_creep && a.status === "pending"
      ).length,
    },
    {
      key: "billed",
      label: "Billed",
      count: projectScoped.filter(
        (a) => a.is_scope_creep && a.status === "approved_billed"
      ).length,
    },
    {
      key: "waived",
      label: "Waived",
      count: projectScoped.filter(
        (a) => a.is_scope_creep && a.status === "waived_free"
      ).length,
    },
    {
      key: "in_scope",
      label: "In-Scope",
      count: projectScoped.filter((a) => !a.is_scope_creep).length,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Clean Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                tab === item.key
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              {item.label}
              <span
                className={cn(
                  "rounded-full px-1.5 text-[10px]",
                  tab === item.key
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                {item.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-slate-400" />
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-slate-400 focus:outline-none"
          >
            <option value="all">All Projects ({alerts.length})</option>
            {uniqueProjects.map((proj) => (
              <option key={proj.id} value={proj.id}>
                {proj.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Spacious Alert Cards */}
      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-14 text-center">
            <p className="text-sm font-semibold text-slate-900">
              No alerts in this filter
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Test incoming client requests in the{" "}
              <Link href="/simulator" className="font-semibold text-emerald-700 underline">
                Chat Simulator
              </Link>{" "}
              to generate live scope-creep alerts.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {filtered.map((alert) => (
            <div key={alert.id} className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <Link
                  href={`/projects/${alert.project_id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-950"
                >
                  {alert.project_name}
                  <span className="font-normal text-slate-400">
                    ({alert.client_name})
                  </span>
                  <ArrowUpRight className="h-3 w-3 text-slate-400" />
                </Link>
              </div>
              <ScopeAlertCard
                alert={alert}
                hourlyRate={alert.hourly_rate}
                onAlertUpdated={handleAlertUpdated}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
