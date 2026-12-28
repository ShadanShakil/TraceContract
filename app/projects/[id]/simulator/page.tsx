import { notFound } from "next/navigation";
import { GlobalSimulatorClient } from "@/components/simulator/global-simulator-client";
import { getProjectById } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

interface ProjectSimulatorPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProjectSimulatorPage({
  params,
}: ProjectSimulatorPageProps) {
  const { id } = await params;
  const project = await getProjectById(id);

  if (!project) {
    notFound();
  }

  return (
    <GlobalSimulatorClient
      initialProjects={[project]}
      initialSelectedId={project.id}
    />
  );
}
