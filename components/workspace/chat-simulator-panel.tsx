"use client";

import * as React from "react";
import {
  AlertTriangle,
  Hash,
  Loader2,
  Send,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatCurrency, formatRelativeTime } from "@/lib/utils";
import type { Project, ScopeAlert } from "@/types";

interface ChatSimulatorPanelProps {
  project: Project;
  alerts: ScopeAlert[];
  onAlertCreated: (alert: ScopeAlert) => void;
}

const ONE_CLICK_PROMPTS = [
  {
    label: "Apple Pay + Dark Mode",
    tag: "Scope Creep",
    message:
      "Can we also add Apple Pay and a dark mode toggle before Friday?",
  },
  {
    label: "Routine Status Check-In",
    tag: "In-Scope",
    message:
      "Hey team, quick check-in — how is the checkout flow and staging preview looking for our review?",
  },
  {
    label: "ERP + Native Mobile App",
    tag: "Major Creep",
    message:
      "Our leadership wants us to integrate SAP ERP sync and also ship a native iOS mobile app alongside the web launch.",
  },
];

export function ChatSimulatorPanel({
  project,
  alerts,
  onAlertCreated,
}: ChatSimulatorPanelProps) {
  const [senderName, setSenderName] = React.useState(
    `Alex (${project.client_name.split(" ")[0]})`
  );
  const [message, setMessage] = React.useState("");
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const bottomRef = React.useRef<HTMLDivElement>(null);

  // Chronological message history for chat view
  const chronologicalMessages = React.useMemo(
    () =>
      [...alerts].sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      ),
    [alerts]
  );

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chronologicalMessages.length, isAnalyzing]);

  async function sendSimulatedMessage(textToSend: string) {
    const clean = textToSend.trim();
    if (!clean || isAnalyzing) return;

    setError(null);
    setIsAnalyzing(true);
    setMessage("");

    try {
      const response = await fetch("/api/messages/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          message: clean,
          senderName: senderName.trim() || "Simulated Client",
          source: "simulator",
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Scope analysis failed.");
      }

      onAlertCreated(data.alert as ScopeAlert);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to analyze message."
      );
      setMessage(clean);
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sendSimulatedMessage(message);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendSimulatedMessage(message);
    }
  }

  const channelDisplay = project.slack_channel_id
    ? `#${project.slack_channel_id.toLowerCase()}`
    : `#${project.client_name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <Card className="flex flex-col overflow-hidden lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.5rem)]">
      {/* Simulator Header */}
      <CardHeader className="border-b border-slate-100 bg-slate-900 text-white p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500/20 text-emerald-400">
              <Hash className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <CardTitle className="truncate text-sm text-white">
                Client Chat Simulator
              </CardTitle>
              <p className="truncate text-[11px] text-slate-400">
                {channelDisplay} &bull; Live Watchdog Active
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Listening
          </span>
        </div>
      </CardHeader>

      {/* Live Chat Stream */}
      <CardContent className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-3.5 min-h-[260px] max-h-[420px]">
        {chronologicalMessages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-8 text-center">
            <Sparkles className="h-7 w-7 text-slate-300" />
            <p className="mt-2 text-xs font-medium text-slate-700">
              Send a simulated client message
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Use the 1-click test prompts below to see instant scope detection.
            </p>
          </div>
        ) : (
          chronologicalMessages.map((item) => (
            <div key={item.id} className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-slate-500 px-1">
                <span className="font-semibold text-slate-700">
                  {item.sender_name || "Client"}
                </span>
                <span>{formatRelativeTime(item.created_at)}</span>
              </div>

              <div
                className={cn(
                  "rounded-xl border p-2.5 text-xs leading-relaxed shadow-sm",
                  item.is_scope_creep
                    ? "border-rose-200 bg-white"
                    : "border-slate-200 bg-white"
                )}
              >
                <p className="text-slate-800">{item.client_message}</p>

                <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-1.5">
                  {item.is_scope_creep ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-700">
                      <AlertTriangle className="h-3 w-3" />
                      Scope Creep Flagged ({item.confidence_score}%)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                      <ShieldCheck className="h-3 w-3" />
                      In-Scope Verified
                    </span>
                  )}

                  {item.is_scope_creep && (
                    <span className="text-[10px] font-bold text-emerald-700">
                      +{formatCurrency(item.calculated_cost)} ({item.estimated_hours}h)
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}

        {isAnalyzing && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2.5 text-xs text-emerald-900">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-700" />
            <span>Comparing message against signed SOW...</span>
          </div>
        )}

        <div ref={bottomRef} />
      </CardContent>

      {/* 1-Click Demo Prompts */}
      <div className="border-t border-slate-200 bg-white px-3.5 py-2.5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          One-Click Test Prompts
        </p>
        <div className="mt-1.5 flex flex-col gap-1.5">
          {ONE_CLICK_PROMPTS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              disabled={isAnalyzing}
              onClick={() => void sendSimulatedMessage(preset.message)}
              className="group flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-left text-[11px] transition-colors hover:border-slate-300 hover:bg-slate-100 disabled:opacity-50"
            >
              <span className="truncate font-medium text-slate-700 group-hover:text-slate-950">
                &ldquo;{preset.message}&rdquo;
              </span>
              <Badge
                variant={preset.tag === "In-Scope" ? "emerald" : "amber"}
                className="shrink-0 px-1.5 py-0 text-[9px]"
              >
                {preset.tag}
              </Badge>
            </button>
          ))}
        </div>
      </div>

      {/* Message Composer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-200 bg-slate-50/60 p-3 space-y-2"
      >
        <div className="flex items-center gap-1.5">
          <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <Input
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            placeholder="Simulated client name"
            className="h-7 bg-white text-xs"
          />
        </div>

        <div className="flex items-end gap-2">
          <Textarea
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a client message and press Enter..."
            className="min-h-[54px] resize-none bg-white text-xs"
            disabled={isAnalyzing}
          />
          <Button
            type="submit"
            size="icon"
            className="h-[54px] w-11 shrink-0"
            disabled={isAnalyzing || !message.trim()}
            aria-label="Send simulated client message"
          >
            {isAnalyzing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>

        {error && <p className="text-[11px] font-medium text-rose-600">{error}</p>}
      </form>
    </Card>
  );
}
