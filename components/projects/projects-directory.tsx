"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FilePlus2,
  FileText,
  Hash,
  MessageSquareCode,
  Search,
  ShieldAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn, formatCurrency } from "@/lib/utils";
import type { ProjectSummary } from "@/types";

interface ProjectsDirectoryProps {
  projects: ProjectSummary[];
}

export function ProjectsDirectory({ projects }: ProjectsDirectoryProps) {
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<
    "all" | "active" | "completed"
  >("all");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.client_name.toLowerCase().includes(q) ||
        (p.slack_channel_id?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [projects, query, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Search & Status Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, clients, or Slack channels..."
            className="pl-9 bg-white"
          />
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 self-start sm:self-auto">
          {(["all", "active", "completed"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors",
                statusFilter === status
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Projects Grid */}
      {filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <FilePlus2 className="h-9 w-9 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-900">
              No matching projects
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              {projects.length === 0
                ? "Upload a signed Statement of Work PDF or paste text to start monitoring."
                : "Try adjusting your search query or status filter."}
            </p>
            {projects.length === 0 && (
              <Link
                href="/projects/new"
                className={cn(buttonVariants({ variant: "emerald", size: "sm" }), "mt-4")}
              >
                Ingest First SOW
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((project) => (
            <Card
              key={project.id}
              className="flex flex-col justify-between transition-all hover:border-slate-300 hover:shadow-md"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <CardTitle className="truncate text-base">
                      {project.name}
                    </CardTitle>
                    <CardDescription className="mt-1 flex items-center gap-1.5 text-xs">
                      <span className="font-medium text-slate-700">
                        {project.client_name}
                      </span>
                      <span>&bull;</span>
                      <span className="font-semibold text-slate-900">
                        {formatCurrency(project.hourly_rate)}/hr
                      </span>
                    </CardDescription>
                  </div>
                  <Badge
                    variant={
                      project.status === "active" ? "emerald" : "secondary"
                    }
                  >
                    {project.status === "active" ? "Active" : "Completed"}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pb-4">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge variant="emerald" className="font-normal">
                    <CheckCircle2 className="h-3 w-3" />
                    {project.deliverable_count} Deliverables
                  </Badge>
                  <Badge variant="rose" className="font-normal">
                    <ShieldAlert className="h-3 w-3" />
                    {project.exclusion_count} Exclusions
                  </Badge>
                  {project.slack_channel_id ? (
                    <Badge variant="sky" className="font-normal">
                      <Hash className="h-3 w-3" />
                      {project.slack_channel_id}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="font-normal">
                      Simulator Only
                    </Badge>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-100 bg-slate-50/80 p-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      Protected
                    </p>
                    <p className="mt-0.5 text-base font-bold text-emerald-700">
                      {formatCurrency(project.protected_revenue)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      Billed
                    </p>
                    <p className="mt-0.5 text-base font-bold text-slate-900">
                      {formatCurrency(project.billed_revenue)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      Pending
                    </p>
                    <p
                      className={cn(
                        "mt-0.5 text-base font-bold",
                        project.pending_alerts_count > 0
                          ? "text-amber-700"
                          : "text-slate-600"
                      )}
                    >
                      {project.pending_alerts_count}
                    </p>
                  </div>
                </div>
              </CardContent>

              <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/projects/${project.id}`}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "h-8 px-2.5 text-xs"
                    )}
                  >
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                    Alerts
                  </Link>
                  <Link
                    href={`/projects/${project.id}/contract`}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "h-8 px-2.5 text-xs"
                    )}
                  >
                    <FileText className="h-3.5 w-3.5 text-slate-500" />
                    SOW
                  </Link>
                  <Link
                    href={`/projects/${project.id}/simulator`}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "h-8 px-2.5 text-xs"
                    )}
                  >
                    <MessageSquareCode className="h-3.5 w-3.5 text-emerald-600" />
                    Simulator
                  </Link>
                </div>

                <Link
                  href={`/projects/${project.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:text-emerald-700"
                >
                  Open
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
