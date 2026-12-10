import Link from "next/link";
import {
  Database,
  FilePlus2,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { getAIEngineMode } from "@/lib/ai/provider";
import { getStorageMode } from "@/lib/db/repository";
import { cn } from "@/lib/utils";

export function Navbar() {
  const storageMode = getStorageMode();
  const aiMode = getAIEngineMode();

  const aiLabel =
    aiMode === "openai"
      ? "OpenAI Live"
      : aiMode === "groq"
        ? "Groq Live"
        : "Local AI Engine";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-emerald-400 shadow-sm transition-transform group-hover:scale-[1.03]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-tight text-slate-900">
                TraceContract
              </span>
              <span className="text-[11px] font-medium text-slate-500 leading-none">
                Scope-Creep Governance
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <LayoutDashboard className="h-4 w-4" />
              Overview
            </Link>
            <Link
              href="/projects/new"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <FilePlus2 className="h-4 w-4" />
              Ingest SOW
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-2 sm:flex">
            <Badge
              variant={aiMode === "local-heuristic" ? "secondary" : "emerald"}
              className="gap-1 font-normal"
            >
              <Sparkles className="h-3 w-3" />
              {aiLabel}
            </Badge>
            <Badge
              variant={storageMode === "supabase" ? "emerald" : "outline"}
              className="gap-1 font-normal"
            >
              <Database className="h-3 w-3" />
              {storageMode === "supabase" ? "Supabase" : "Local Seed DB"}
            </Badge>
          </div>

          <Link
            href="/projects/new"
            className={cn(buttonVariants({ variant: "default", size: "sm" }))}
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            New Project
          </Link>
        </div>
      </div>
    </header>
  );
}
