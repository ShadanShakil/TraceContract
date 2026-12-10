import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  DollarSign,
  FilePlus2,
  FolderKanban,
  Hash,
  MessageSquareWarning,
  ShieldAlert,
  TrendingUp,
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
import { getDashboardOverview } from "@/lib/db/repository";
import { cn, formatCurrency, formatRelativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { kpis, projects, recentAlerts } = await getDashboardOverview();

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="emerald">Watchdog Active</Badge>
            <span className="text-xs text-slate-500">
              Real-time SOW Change-Order Governance
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Revenue Protection Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor signed Statements of Work against client messages, quantify
            out-of-scope requests, and convert scope creep into approved Change Orders.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {projects[0] && (
            <Link
              href={`/projects/${projects[0].id}`}
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              Launch Demo Simulator
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
          <Link
            href="/projects/new"
            className={cn(buttonVariants({ variant: "emerald" }))}
          >
            <FilePlus2 className="h-4 w-4" />
            Ingest New SOW
          </Link>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-emerald-200/80 bg-gradient-to-b from-emerald-50/40 to-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
              Protected Revenue Caught
            </CardTitle>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <DollarSign className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight text-slate-900">
              {formatCurrency(kpis.protected_revenue)}
            </div>
            <p className="mt-1 text-xs text-emerald-700 font-medium">
              {formatCurrency(kpis.billed_revenue)} approved &amp; billed so far
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Out-of-Scope Alerts Pending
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
                ? "Change-Order drafts ready for review"
                : "All flagged items resolved"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Monitored Projects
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
              Average Scope-Creep Rate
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
              {kpis.total_scope_creep_flags} flagged of{" "}
              {kpis.total_analyzed_messages} analyzed messages
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Main Content Grid: Active Projects + Recent Alerts */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Active Projects Grid */}
        <section className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Monitored Projects
              </h2>
              <p className="text-xs text-slate-500">
                Select a project to inspect SOW boundaries, review alerts, or test
                the live Client Chat Simulator.
              </p>
            </div>
            <Badge variant="outline">{projects.length} total</Badge>
          </div>

          {projects.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <FilePlus2 className="h-10 w-10 text-slate-300" />
                <h3 className="mt-3 text-base font-semibold text-slate-900">
                  No contracts monitored yet
                </h3>
                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  Upload a Statement of Work PDF or paste contract text to
                  activate automated scope-creep protection.
                </p>
                <Link
                  href="/projects/new"
                  className={cn(
                    buttonVariants({ variant: "default" }),
                    "mt-4"
                  )}
                >
                  Create First Project
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {projects.map((project) => (
                <Card
                  key={project.id}
                  className="flex flex-col justify-between transition-all hover:border-slate-300 hover:shadow-md"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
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

                  <CardContent className="space-y-3 pb-4">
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

                    <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-100 bg-slate-50/80 p-3">
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                          Protected Revenue
                        </p>
                        <p className="mt-0.5 text-lg font-bold text-emerald-700">
                          {formatCurrency(project.protected_revenue)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                          Pending Alerts
                        </p>
                        <p
                          className={cn(
                            "mt-0.5 text-lg font-bold",
                            project.pending_alerts_count > 0
                              ? "text-amber-700"
                              : "text-slate-700"
                          )}
                        >
                          {project.pending_alerts_count}
                        </p>
                      </div>
                    </div>
                  </CardContent>

                  <CardFooter className="border-t border-slate-100 pt-3">
                    <Link
                      href={`/projects/${project.id}`}
                      className={cn(
                        buttonVariants({ variant: "default", size: "sm" }),
                        "w-full justify-between"
                      )}
                    >
                      Open Governance Workspace
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Recent Out-of-Scope Alerts Activity */}
        <section className="space-y-4 lg:col-span-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Recent Scope Flags
              </h2>
              <p className="text-xs text-slate-500">
                Latest out-of-scope asks caught across channels.
              </p>
            </div>
          </div>

          <Card>
            <CardContent className="divide-y divide-slate-100 p-0">
              {recentAlerts.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  No out-of-scope alerts detected yet.
                </div>
              ) : (
                recentAlerts.map((alert) => (
                  <Link
                    key={alert.id}
                    href={`/projects/${alert.project_id}`}
                    className="block p-4 transition-colors hover:bg-slate-50"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <MessageSquareWarning className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                        <span className="truncate text-xs font-semibold text-slate-900">
                          {alert.project_name}
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {formatRelativeTime(alert.created_at)}
                      </span>
                    </div>

                    <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">
                      &ldquo;{alert.client_message}&rdquo;
                    </p>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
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
                        <span className="text-[11px] text-slate-500">
                          {alert.estimated_hours}h
                        </span>
                      </div>

                      <span className="text-xs font-bold text-emerald-700">
                        +{formatCurrency(alert.calculated_cost)}
                      </span>
                    </div>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}
