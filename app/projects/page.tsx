import Link from "next/link";
import { FilePlus2 } from "lucide-react";
import { ProjectsDirectory } from "@/components/projects/projects-directory";
import { buttonVariants } from "@/components/ui/button";
import { getDashboardOverview } from "@/lib/db/repository";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const { projects } = await getDashboardOverview();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Projects &amp; Contracts
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage signed Statements of Work, jump directly to Scope Alerts, SOW
            rules, or test client messages.
          </p>
        </div>

        <Link
          href="/projects/new"
          className={cn(buttonVariants({ variant: "emerald" }))}
        >
          <FilePlus2 className="h-4 w-4" />
          Ingest New SOW
        </Link>
      </div>

      <ProjectsDirectory projects={projects} />
    </div>
  );
}
