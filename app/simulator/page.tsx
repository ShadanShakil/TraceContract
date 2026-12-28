import { GlobalSimulatorClient } from "@/components/simulator/global-simulator-client";
import { listProjectsWithDetails } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export default async function SimulatorPage() {
  const projects = await listProjectsWithDetails();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Client Chat Simulator
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Simulate incoming client messages against any signed SOW to verify
          real-time scope-creep detection and Change-Order quotes.
        </p>
      </div>

      <GlobalSimulatorClient initialProjects={projects} />
    </div>
  );
}
