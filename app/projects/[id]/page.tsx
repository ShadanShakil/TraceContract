import { notFound } from "next/navigation";
import { ProjectAlertsView } from "@/components/workspace/project-alerts-view";
import { getProjectById } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

interface ProjectAlertsPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProjectAlertsPage({
  params,
}: ProjectAlertsPageProps) {
  const { id } = await params;
  const project = await getProjectById(id);

  if (!project) {
    notFound();
  }

  return (
    <ProjectAlertsView
      initialAlerts={project.scope_alerts}
      hourlyRate={project.hourly_rate}
    />
  );
}
