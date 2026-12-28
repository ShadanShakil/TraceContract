import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ContractIngestionForm } from "@/components/contracts/contract-ingestion-form";

export default function NewProjectPage() {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Projects
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          New Project &amp; Contract Ingestion
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Upload a signed Statement of Work PDF or paste contract text.
          TraceContract extracts Deliverables, Exclusions, and Revision Limits
          into an enforceable governance truth source.
        </p>
      </div>

      <ContractIngestionForm />
    </div>
  );
}
