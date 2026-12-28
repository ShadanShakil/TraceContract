import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  DollarSign,
  FilePlus2,
  FolderKanban,
  Hash,
  MessageSquareCode,
  MessageSquareWarning,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getDashboardOverview } from "@/lib/db/repository";
import { cn, formatCurrency, formatRelativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { kpis, projects, recentAlerts } = await getDashboardOverview();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
            Watchdog Active
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Revenue protection snapshot across all monitored Statements of Work.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/simulator"
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            <MessageSquareCode className="h-4 w-4 text-slate-500" />
            Chat Simulator
          </Link>
          <Link
            href="/projects/new"
            className={cn(buttonVariants({ variant: "emerald" }))}
          >
            <FilePlus2 className="h-4 w-4" />
            Ingest New SOW
          </Link>
        </div>
      </div>

      {/* 4 Clean KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="border-emerald-200/80 bg-gradient-to-b from-emerald-50/40 to-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
              Protected Revenue
            </CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <DollarSign className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight text-slate-900">
              {formatCurrency(kpis.protected_revenue)}
            </div>
            <p className="mt-1 text-xs font-medium text-emerald-700">
              {formatCurrency(kpis.billed_revenue)} approved &amp; billed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pending Alerts
            </CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight text-slate-900">
              {kpis.pending_alerts_count}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {kpis.pending_alerts_count > 0
                ? "Change Orders awaiting review"
                : "All flagged asks resolved"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Projects
            </CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <FolderKanban className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight text-slate-900">
              {kpis.active_projects_count}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {projects.filter((p) => Boolean(p.slack_channel_id)).length} bound
              to live Slack channels
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Scope-Creep Rate
            </CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
              <TrendingUp className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight text-slate-900">
              {kpis.average_scope_creep_rate}%
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {kpis.total_scope_creep_flags} of {kpis.total_analyzed_messages}{" "}
              analyzed messages
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Compact Two-Column Summary */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Monitored Contracts List */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <CardTitle className="text-base">Monitored Projects</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">
                Active SOW contracts watched for out-of-scope asks.
              </p>
            </div>
            <Link
              href="/projects"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-950"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>

          <CardContent className="divide-y divide-slate-100 p-0">
            {projects.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center px-6">
                <FilePlus2 className="h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-900">
                  No contracts monitored yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Upload a Statement of Work PDF to get started.
                </p>
                <Link
                  href="/projects/new"
                  className={cn(buttonVariants({ size: "sm" }), "mt-4")}
                >
                  Ingest First SOW
                </Link>
              </div>
            ) : (
              projects.slice(0, 5).map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-slate-50/90"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {project.name}
                      </p>
                      {project.slack_channel_id && (
                        <span className="hidden items-center gap-0.5 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700 sm:inline-flex">
                          <Hash className="h-2.5 w-2.5" />
                          {project.slack_channel_id}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {project.client_name} &bull;{" "}
                      {formatCurrency(project.hourly_rate)}/hr &bull;{" "}
                      {project.deliverable_count} deliverables,{" "}
                      {project.exclusion_count} exclusions
                    </p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <p className="text-sm font-bold text-emerald-700">
                        {formatCurrency(project.protected_revenue)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {project.pending_alerts_count > 0
                          ? `${project.pending_alerts_count} pending`
                          : "Up to date"}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-300" />
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent Scope Flags */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <CardTitle className="text-base">Recent Scope Flags</CardTitle>
              <p className="mt-0.5 text-xs text-slate-500">
                Latest out-of-scope requests detected.
              </p>
            </div>
            <Link
              href="/alerts"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-950"
            >
              All alerts
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>

          <CardContent className="divide-y divide-slate-100 p-0">
            {recentAlerts.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 px-6">
                No out-of-scope flags detected yet. Try the Chat Simulator to
                test live detection.
              </div>
            ) : (
              recentAlerts.slice(0, 4).map((alert) => (
                <Link
                  key={alert.id}
                  href={`/projects/${alert.project_id}`}
                  className="block px-5 py-3.5 transition-colors hover:bg-slate-50/90"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <MessageSquareWarning className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                      <span className="truncate text-xs font-semibold text-slate-900">
                        {alert.project_name}
                      </span>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate-400">
                      {formatRelativeTime(alert.created_at)}
                    </span>
                  </div>

                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                    &ldquo;{alert.client_message}&rdquo;
                  </p>

                  <div className="mt-2 flex items-center justify-between">
                    <Badge
                      variant={
                        alert.status === "approved_billed"
                          ? "emerald"
                          : alert.status === "pending"
                            ? "amber"
                            : "secondary"
                      }
                      className="text-[10px] px-2 py-0"
                    >
                      {alert.status === "approved_billed"
                        ? "Billed"
                        : alert.status === "pending"
                          ? "Pending"
                          : alert.status === "waived_free"
                            ? "Waived"
                            : "Dismissed"}
                    </Badge>
                    <span className="text-xs font-bold text-emerald-700">
                      +{formatCurrency(alert.calculated_cost)} (
                      {alert.estimated_hours}h)
                    </span>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
