import { notFound } from "next/navigation";
import { ProjectContractView } from "@/components/workspace/project-contract-view";
import { getProjectById } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

interface ProjectContractPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProjectContractPage({
  params,
}: ProjectContractPageProps) {
  const { id } = await params;
  const project = await getProjectById(id);

  if (!project) {
    notFound();
  }

  return <ProjectContractView initialProject={project} />;
}
