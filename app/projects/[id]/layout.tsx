import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Hash } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ProjectSubnav } from "@/components/workspace/project-subnav";
import { getProjectById } from "@/lib/db/repository";
import { formatCurrency, roundCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface ProjectLayoutProps {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}

export default async function ProjectLayout({
  children,
  params,
}: ProjectLayoutProps) {
  const { id } = await params;
  const project = await getProjectById(id);

  if (!project) {
    notFound();
  }

  const creepAlerts = project.scope_alerts.filter((a) => a.is_scope_creep);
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

  return (
    <div className="space-y-6">
      {/* Clean Project Header */}
      <div className="space-y-4">
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Projects
        </Link>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {project.name}
              </h1>
              <Badge
                variant={project.status === "active" ? "emerald" : "secondary"}
              >
                {project.status === "active" ? "Active" : "Completed"}
              </Badge>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-slate-700">
                {project.client_name}
              </span>
              <span>&bull;</span>
              <span className="font-semibold text-slate-900">
                {formatCurrency(project.hourly_rate)}/hr
              </span>
              {project.slack_channel_id && (
                <>
                  <span>&bull;</span>
                  <span className="inline-flex items-center gap-1 text-sky-700 font-medium">
                    <Hash className="h-3 w-3" />
                    {project.slack_channel_id}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Compact Metric Strip */}
          <div className="flex items-center gap-5 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Protected
              </p>
              <p className="text-base font-bold text-emerald-700">
                {formatCurrency(protectedRevenue)}
              </p>
            </div>
            <div className="h-7 w-px bg-slate-200" />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Billed
              </p>
              <p className="text-base font-bold text-slate-900">
                {formatCurrency(billedRevenue)}
              </p>
            </div>
            <div className="h-7 w-px bg-slate-200" />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Pending
              </p>
              <p className="text-base font-bold text-amber-700">
                {pendingCount}
              </p>
            </div>
          </div>
        </div>

        {/* Sub-page Route Tabs */}
        <ProjectSubnav
          projectId={project.id}
          pendingAlertsCount={pendingCount}
          scopeItemsCount={project.scope_items.length}
        />
      </div>

      {/* Active Sub-page Content */}
      <div>{children}</div>
    </div>
  );
}
