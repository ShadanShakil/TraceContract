"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  Database,
  FilePlus2,
  FolderKanban,
  LayoutDashboard,
  Menu,
  MessageSquareCode,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AIEngineMode, ProjectSummary, StorageMode } from "@/types";

export interface SidebarProps {
  projects: ProjectSummary[];
  pendingAlertsCount: number;
  aiMode: AIEngineMode;
  storageMode: StorageMode;
}

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/projects", label: "Projects", icon: FolderKanban, exact: true },
  { href: "/alerts", label: "Scope Alerts", icon: AlertTriangle, exact: false },
  { href: "/simulator", label: "Chat Simulator", icon: MessageSquareCode, exact: false },
  { href: "/settings", label: "Settings", icon: Settings, exact: false },
];

export function Sidebar({
  projects,
  pendingAlertsCount,
  aiMode,
  storageMode,
}: SidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const aiLabel =
    aiMode === "openai"
      ? "OpenAI Live"
      : aiMode === "groq"
        ? "Groq Live"
        : "Local Engine";

  function isNavActive(href: string, exact: boolean) {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200/90">
      {/* Brand Lockup */}
      <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-emerald-400 shadow-sm transition-transform group-hover:scale-[1.03]">
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-tight text-slate-900 leading-tight">
              TraceContract
            </span>
            <span className="text-[10px] font-medium text-slate-400 leading-tight">
              Scope Governance
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary Action */}
      <div className="p-4 pb-2">
        <Link
          href="/projects/new"
          className={cn(
            "flex w-full items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold shadow-sm transition-colors",
            pathname === "/projects/new"
              ? "bg-emerald-700 text-white"
              : "bg-slate-900 text-white hover:bg-slate-800"
          )}
        >
          <FilePlus2 className="h-3.5 w-3.5" />
          Ingest New SOW
        </Link>
      </div>

      {/* Main Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-6">
        <div>
          <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          <nav className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.href, item.exact);
              const showBadge =
                item.href === "/alerts" && pendingAlertsCount > 0;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-slate-900/5 text-slate-950 font-semibold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active ? "text-emerald-600" : "text-slate-400"
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {showBadge && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-100 px-1.5 text-[10px] font-bold text-amber-800">
                      {pendingAlertsCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Active Projects Quick Jump */}
        <div>
          <div className="flex items-center justify-between px-2.5 pb-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Active Contracts
            </p>
            <span className="text-[10px] font-medium text-slate-400">
              {projects.length}
            </span>
          </div>

          {projects.length === 0 ? (
            <p className="px-2.5 py-1.5 text-xs text-slate-400">
              No contracts yet.
            </p>
          ) : (
            <nav className="space-y-0.5">
              {projects.slice(0, 6).map((project) => {
                const projectBase = `/projects/${project.id}`;
                const active =
                  pathname === projectBase ||
                  pathname.startsWith(`${projectBase}/`);

                return (
                  <Link
                    key={project.id}
                    href={projectBase}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors",
                      active
                        ? "bg-emerald-50 text-emerald-950 font-semibold"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          "h-2 w-2 shrink-0 rounded-full",
                          project.status === "active"
                            ? "bg-emerald-500"
                            : "bg-slate-300"
                        )}
                      />
                      <span className="truncate">{project.name}</span>
                    </span>
                    {project.pending_alerts_count > 0 && (
                      <span className="shrink-0 rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                        {project.pending_alerts_count}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </div>

      {/* Footer System Status */}
      <div className="border-t border-slate-100 p-3">
        <Link
          href="/settings"
          className="flex flex-col gap-1.5 rounded-lg bg-slate-50 p-2.5 text-[11px] transition-colors hover:bg-slate-100"
        >
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-medium text-slate-700">
              <Sparkles className="h-3 w-3 text-emerald-600" />
              {aiLabel}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          </div>
          <div className="flex items-center gap-1.5 text-slate-500">
            <Database className="h-3 w-3 text-slate-400" />
            {storageMode === "supabase" ? "Supabase Postgres" : "Local Seed DB"}
          </div>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold text-slate-900">
              TraceContract
            </span>
          </Link>
        </div>

        <Link
          href="/projects/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
        >
          <FilePlus2 className="h-3.5 w-3.5" />
          New SOW
        </Link>
      </header>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Slide-Over Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-200 ease-out lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {sidebarContent}
      </aside>

      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        {sidebarContent}
      </aside>
    </>
  );
}
