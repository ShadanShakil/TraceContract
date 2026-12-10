"use client";

import * as React from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  DollarSign,
  Gift,
  Hash,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatCurrency, formatRelativeTime, roundCurrency } from "@/lib/utils";
import type { AlertStatus, ScopeAlert } from "@/types";

type FilterTab = "all" | "creep" | "pending" | "billed" | "in_scope";

interface AlertFeedPanelProps {
  alerts: ScopeAlert[];
  hourlyRate: number;
  onAlertUpdated: (updated: ScopeAlert) => void;
}

interface AlertCardItemProps {
  alert: ScopeAlert;
  hourlyRate: number;
  onAlertUpdated: (updated: ScopeAlert) => void;
}

function ScopeAlertCard({
  alert,
  hourlyRate,
  onAlertUpdated,
}: AlertCardItemProps) {
  const [hoursInput, setHoursInput] = React.useState(
    String(alert.estimated_hours)
  );
  const [replyDraft, setReplyDraft] = React.useState(
    alert.suggested_reply ?? ""
  );
  const [copied, setCopied] = React.useState(false);
  const [savingAction, setSavingAction] = React.useState<string | null>(null);
  const [saveMessage, setSaveMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    setHoursInput(String(alert.estimated_hours));
  }, [alert.estimated_hours]);

  React.useEffect(() => {
    setReplyDraft(alert.suggested_reply ?? "");
  }, [alert.suggested_reply]);

  const numericHours = Math.max(0, Number(hoursInput) || 0);
  const liveCost = roundCurrency(numericHours * hourlyRate);

  async function persistChanges(
    updates: {
      estimated_hours?: number;
      suggested_reply?: string;
      status?: AlertStatus;
    },
    actionKey: string
  ) {
    setSavingAction(actionKey);
    setSaveMessage(null);
    try {
      const response = await fetch(`/api/alerts/${alert.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Update failed");
      }
      onAlertUpdated(data.alert as ScopeAlert);
      if (actionKey === "hours" || actionKey === "reply") {
        setSaveMessage("Saved");
        setTimeout(() => setSaveMessage(null), 1500);
      }
    } catch (err) {
      console.error("Failed to update alert:", err);
    } finally {
      setSavingAction(null);
    }
  }

  async function handleCopyReply() {
    if (!replyDraft.trim()) return;
    await navigator.clipboard.writeText(replyDraft);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // Compact verified In-Scope card
  if (!alert.is_scope_creep) {
    return (
      <Card className="border-emerald-200/70 bg-emerald-50/20">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="emerald">
                <ShieldCheck className="h-3 w-3" />
                In-Scope Verified
              </Badge>
              <Badge variant="outline" className="text-[11px] font-normal">
                {alert.source === "slack" ? (
                  <Hash className="h-3 w-3 text-sky-600" />
                ) : (
                  <MessageSquare className="h-3 w-3 text-slate-500" />
                )}
                {alert.source === "slack" ? "Slack" : "Simulator"}
              </Badge>
              <span className="text-xs font-medium text-slate-700">
                {alert.sender_name || "Client"}
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              {formatRelativeTime(alert.created_at)}
            </span>
          </div>

          <p className="mt-2.5 rounded-lg border border-slate-200/70 bg-white px-3 py-2 text-xs text-slate-700">
            &ldquo;{alert.client_message}&rdquo;
          </p>

          <p className="mt-2 text-xs text-emerald-800/90">
            {alert.contract_gap_reasoning}
          </p>
        </CardContent>
      </Card>
    );
  }

  const statusConfig: Record<
    AlertStatus,
    { label: string; variant: "amber" | "emerald" | "secondary" | "outline" }
  > = {
    pending: { label: "Pending Review", variant: "amber" },
    approved_billed: { label: "Approved & Billed", variant: "emerald" },
    waived_free: { label: "Waived as Goodwill", variant: "secondary" },
    dismissed: { label: "Dismissed", variant: "outline" },
  };

  const currentStatus = statusConfig[alert.status];

  return (
    <Card
      className={cn(
        "overflow-hidden transition-all",
        alert.status === "pending"
          ? "border-amber-300/90 shadow-sm"
          : alert.status === "approved_billed"
            ? "border-emerald-300/90"
            : "border-slate-200 opacity-85"
      )}
    >
      {/* Top Status Bar */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5",
          alert.status === "pending"
            ? "border-amber-100 bg-amber-50/60"
            : alert.status === "approved_billed"
              ? "border-emerald-100 bg-emerald-50/60"
              : "border-slate-100 bg-slate-50/70"
        )}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="rose">
            <AlertTriangle className="h-3 w-3" />
            Scope Creep &bull; {alert.confidence_score}%
          </Badge>
          <Badge variant={currentStatus.variant}>{currentStatus.label}</Badge>
          <Badge variant="outline" className="text-[11px] font-normal">
            {alert.source === "slack" ? (
              <Hash className="h-3 w-3 text-sky-600" />
            ) : (
              <MessageSquare className="h-3 w-3 text-slate-500" />
            )}
            {alert.source === "slack" ? "Slack" : "Simulator"}
          </Badge>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          {saveMessage && (
            <span className="font-medium text-emerald-700">{saveMessage}</span>
          )}
          <span className="font-medium text-slate-700">
            {alert.sender_name || "Client"}
          </span>
          <span>&bull;</span>
          <span>{formatRelativeTime(alert.created_at)}</span>
        </div>
      </div>

      <CardContent className="space-y-4 p-4">
        {/* Original Client Quote */}
        <blockquote className="rounded-lg border-l-4 border-l-slate-900 border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm leading-relaxed text-slate-800">
          &ldquo;{alert.client_message}&rdquo;
        </blockquote>

        {/* AI Contractual Gap Reasoning */}
        <div className="rounded-lg border border-rose-200/70 bg-rose-50/40 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-rose-800">
            <Sparkles className="h-3.5 w-3.5" />
            Why This Violates the Signed SOW
          </div>
          <p className="mt-1 text-xs leading-relaxed text-rose-950/90">
            {alert.contract_gap_reasoning}
          </p>
        </div>

        {/* Live Cost & Hours Calculator */}
        <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3 sm:grid-cols-3">
          <div>
            <label className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <Clock className="h-3 w-3" />
              Est. Extra Hours
            </label>
            <div className="mt-1 flex items-center gap-1.5">
              <Input
                type="number"
                min={0}
                step="0.5"
                value={hoursInput}
                onChange={(e) => setHoursInput(e.target.value)}
                onBlur={() => {
                  if (numericHours !== alert.estimated_hours) {
                    void persistChanges(
                      { estimated_hours: numericHours },
                      "hours"
                    );
                  }
                }}
                className="h-8 bg-white font-semibold"
              />
              <span className="text-xs text-slate-500">hrs</span>
            </div>
          </div>

          <div className="flex flex-col justify-center">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Contract Rate
            </span>
            <p className="mt-1 text-sm font-semibold text-slate-700">
              {formatCurrency(hourlyRate)} / hr
            </p>
          </div>

          <div className="flex flex-col justify-center rounded-md border border-emerald-200/80 bg-emerald-50/70 px-3 py-1.5">
            <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
              <DollarSign className="h-3 w-3" />
              Change-Order Value
            </span>
            <p className="mt-0.5 text-lg font-bold text-emerald-700">
              {formatCurrency(liveCost)}
            </p>
          </div>
        </div>

        {/* Editable Change-Order Draft */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700">
              Auto-Drafted Change-Order Reply
            </label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 px-2.5 text-xs"
              onClick={handleCopyReply}
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" />
                  <span className="text-emerald-700">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy to Clipboard
                </>
              )}
            </Button>
          </div>

          <Textarea
            rows={4}
            value={replyDraft}
            onChange={(e) => setReplyDraft(e.target.value)}
            onBlur={() => {
              if (replyDraft !== (alert.suggested_reply ?? "")) {
                void persistChanges({ suggested_reply: replyDraft }, "reply");
              }
            }}
            className="text-xs leading-relaxed"
          />
        </div>

        {/* Governance Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={
                alert.status === "approved_billed" ? "secondary" : "emerald"
              }
              size="sm"
              disabled={savingAction !== null}
              onClick={() =>
                persistChanges(
                  {
                    estimated_hours: numericHours,
                    suggested_reply: replyDraft,
                    status: "approved_billed",
                  },
                  "approve"
                )
              }
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {alert.status === "approved_billed"
                ? "Billed ✓"
                : "Approve & Mark Billed"}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={savingAction !== null}
              onClick={() =>
                persistChanges(
                  {
                    estimated_hours: numericHours,
                    suggested_reply: replyDraft,
                    status: "waived_free",
                  },
                  "waive"
                )
              }
            >
              <Gift className="h-3.5 w-3.5 text-amber-600" />
              Waive as Goodwill
            </Button>
          </div>

          {alert.status !== "dismissed" && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs text-slate-500 hover:text-slate-800"
              disabled={savingAction !== null}
              onClick={() =>
                persistChanges({ status: "dismissed" }, "dismiss")
              }
            >
              <XCircle className="h-3.5 w-3.5" />
              Dismiss
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function AlertFeedPanel({
  alerts,
  hourlyRate,
  onAlertUpdated,
}: AlertFeedPanelProps) {
  const [filter, setFilter] = React.useState<FilterTab>("all");

  const filteredAlerts = React.useMemo(() => {
    switch (filter) {
      case "creep":
        return alerts.filter((a) => a.is_scope_creep);
      case "pending":
        return alerts.filter((a) => a.is_scope_creep && a.status === "pending");
      case "billed":
        return alerts.filter(
          (a) => a.is_scope_creep && a.status === "approved_billed"
        );
      case "in_scope":
        return alerts.filter((a) => !a.is_scope_creep);
      default:
        return alerts;
    }
  }, [alerts, filter]);

  const counts = {
    all: alerts.length,
    creep: alerts.filter((a) => a.is_scope_creep).length,
    pending: alerts.filter((a) => a.is_scope_creep && a.status === "pending")
      .length,
    billed: alerts.filter(
      (a) => a.is_scope_creep && a.status === "approved_billed"
    ).length,
    in_scope: alerts.filter((a) => !a.is_scope_creep).length,
  };

  const tabs: Array<{ key: FilterTab; label: string; count: number }> = [
    { key: "all", label: "All", count: counts.all },
    { key: "creep", label: "Scope Creep", count: counts.creep },
    { key: "pending", label: "Pending", count: counts.pending },
    { key: "billed", label: "Billed", count: counts.billed },
    { key: "in_scope", label: "In-Scope", count: counts.in_scope },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Scope-Creep Alert Feed
          </h2>
          <p className="text-xs text-slate-500">
            Review flagged client asks, adjust hours live, and approve Change
            Orders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                filter === tab.key
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              {tab.label}
              <span
                className={cn(
                  "rounded-full px-1.5 text-[10px]",
                  filter === tab.key
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {filteredAlerts.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <ShieldCheck className="h-9 w-9 text-slate-300" />
            <p className="mt-2.5 text-sm font-semibold text-slate-900">
              No messages in this view
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              Try sending a simulated client message in the right-hand Chat
              Simulator to watch TraceContract analyze it live.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredAlerts.map((alert) => (
            <ScopeAlertCard
              key={alert.id}
              alert={alert}
              hourlyRate={hourlyRate}
              onAlertUpdated={onAlertUpdated}
            />
          ))}
        </div>
      )}
    </div>
  );
}
