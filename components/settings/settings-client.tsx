"use client";

import * as React from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Database,
  Hash,
  ShieldCheck,
  Sparkles,
  Webhook,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AIEngineMode, ProjectSummary, StorageMode } from "@/types";

interface SettingsClientProps {
  aiMode: AIEngineMode;
  storageMode: StorageMode;
  slackConfigured: boolean;
  projects: ProjectSummary[];
}

export function SettingsClient({
  aiMode,
  storageMode,
  slackConfigured,
  projects,
}: SettingsClientProps) {
  const [copied, setCopied] = React.useState(false);

  async function handleCopyWebhook() {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://your-domain.com";
    await navigator.clipboard.writeText(`${origin}/api/webhooks/slack`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      {/* System Health Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              AI Analysis Engine
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Badge
              variant={aiMode === "local-heuristic" ? "secondary" : "emerald"}
            >
              {aiMode === "openai"
                ? "OpenAI (gpt-4o-mini)"
                : aiMode === "groq"
                  ? "Groq (Llama 3.3 70B)"
                  : "Local Deterministic Engine"}
            </Badge>
            <p className="text-xs text-slate-500">
              {aiMode === "local-heuristic"
                ? "Running zero-config local engine. Add OPENAI_API_KEY or GROQ_API_KEY in .env.local for live LLM inference."
                : "Connected to live cloud LLM via Vercel AI SDK with automatic local fallback."}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Database className="h-4 w-4 text-sky-600" />
              Persistence Layer
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Badge variant={storageMode === "supabase" ? "emerald" : "outline"}>
              {storageMode === "supabase"
                ? "Supabase PostgreSQL"
                : "Local JSON Store"}
            </Badge>
            <p className="text-xs text-slate-500">
              {storageMode === "supabase"
                ? "Connected to managed PostgreSQL database."
                : "Persisting locally to .tracecontract-data.json. Add Supabase keys in .env.local for cloud DB."}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldCheck className="h-4 w-4 text-slate-700" />
              Slack Events Security
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Badge variant={slackConfigured ? "emerald" : "amber"}>
              {slackConfigured
                ? "HMAC-SHA256 Active"
                : "Signing Secret Not Set"}
            </Badge>
            <p className="text-xs text-slate-500">
              {slackConfigured
                ? "Incoming Slack webhooks verified with HMAC-SHA256 + 5-min replay protection."
                : "Add SLACK_SIGNING_SECRET in .env.local to activate live Slack Events API verification."}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Slack Webhook Endpoint & Setup */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Webhook className="h-4 w-4 text-slate-700" />
            Slack Events API Webhook
          </CardTitle>
          <CardDescription>
            Paste this Request URL into your Slack App Event Subscriptions
            settings and subscribe to <code>message.channels</code>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <code className="text-xs font-mono text-slate-800">
              POST /api/webhooks/slack
            </code>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyWebhook}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied Full URL
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Webhook URL
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Bound Slack Channels */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Project Channel Bindings</CardTitle>
          <CardDescription>
            Each monitored project can bind to a unique Slack channel ID. Edit
            bindings inside each project&apos;s Contract &amp; SOW tab.
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100 p-0">
          {projects.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No projects configured yet.
            </div>
          ) : (
            projects.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between px-6 py-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {p.name}
                  </p>
                  <p className="text-xs text-slate-500">{p.client_name}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {p.slack_channel_id ? (
                    <Badge variant="sky">
                      <Hash className="h-3 w-3" />
                      {p.slack_channel_id}
                    </Badge>
                  ) : (
                    <Badge variant="outline">Unbound</Badge>
                  )}
                  <Link
                    href={`/projects/${p.id}/contract`}
                    className="text-xs font-semibold text-slate-700 hover:text-slate-950 underline"
                  >
                    Configure
                  </Link>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
