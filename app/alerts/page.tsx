import Link from "next/link";
import { MessageSquareCode } from "lucide-react";
import { GlobalAlertsClient } from "@/components/alerts/global-alerts-client";
import { buttonVariants } from "@/components/ui/button";
import { listAllAlertsWithProject } from "@/lib/db/repository";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AlertsPage() {
  const alerts = await listAllAlertsWithProject();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Scope-Creep Alerts
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review flagged client asks across all projects, edit hours live, and
            approve or waive Change Orders.
          </p>
        </div>

        <Link
          href="/simulator"
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          <MessageSquareCode className="h-4 w-4 text-emerald-600" />
          Test in Chat Simulator
        </Link>
      </div>

      <GlobalAlertsClient initialAlerts={alerts} />
    </div>
  );
}
