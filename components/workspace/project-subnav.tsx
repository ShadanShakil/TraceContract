"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertTriangle, FileText, MessageSquareCode } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProjectSubnavProps {
  projectId: string;
  pendingAlertsCount: number;
  scopeItemsCount: number;
}

export function ProjectSubnav({
  projectId,
  pendingAlertsCount,
  scopeItemsCount,
}: ProjectSubnavProps) {
  const pathname = usePathname();
  const base = `/projects/${projectId}`;

  const tabs = [
    {
      href: base,
      label: "Scope Alerts",
      icon: AlertTriangle,
      badge: pendingAlertsCount > 0 ? String(pendingAlertsCount) : null,
      badgeTone: "amber" as const,
      active: pathname === base,
    },
    {
      href: `${base}/contract`,
      label: "Contract & SOW",
      icon: FileText,
      badge: String(scopeItemsCount),
      badgeTone: "slate" as const,
      active: pathname === `${base}/contract`,
    },
    {
      href: `${base}/simulator`,
      label: "Chat Simulator",
      icon: MessageSquareCode,
      badge: null,
      badgeTone: "slate" as const,
      active: pathname === `${base}/simulator`,
    },
  ];

  return (
    <nav className="flex flex-wrap items-center gap-1 border-b border-slate-200">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors -mb-px",
              tab.active
                ? "border-slate-900 text-slate-950 font-semibold"
                : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-900"
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4",
                tab.active ? "text-emerald-600" : "text-slate-400"
              )}
            />
            {tab.label}
            {tab.badge && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                  tab.badgeTone === "amber"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                {tab.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
