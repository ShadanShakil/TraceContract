"use client";

import * as React from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  DollarSign,
  FileText,
  Hash,
  Pencil,
  RotateCcw,
  Save,
  ShieldAlert,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";
import type { Project, ScopeItem } from "@/types";

interface ContractTruthPanelProps {
  project: Project;
  scopeItems: ScopeItem[];
  onProjectUpdated: (updated: Project) => void;
}

export function ContractTruthPanel({
  project,
  scopeItems,
  onProjectUpdated,
}: ContractTruthPanelProps) {
  const [showRawSow, setShowRawSow] = React.useState(false);
  const [isEditingTerms, setIsEditingTerms] = React.useState(false);
  const [rateDraft, setRateDraft] = React.useState(String(project.hourly_rate));
  const [channelDraft, setChannelDraft] = React.useState(
    project.slack_channel_id ?? ""
  );
  const [savingTerms, setSavingTerms] = React.useState(false);
  const [termsError, setTermsError] = React.useState<string | null>(null);
  const [copiedWebhook, setCopiedWebhook] = React.useState(false);

  const deliverables = scopeItems.filter((i) => i.category === "deliverable");
  const exclusions = scopeItems.filter((i) => i.category === "exclusion");
  const revisions = scopeItems.filter((i) => i.category === "revision_limit");
  const timelines = scopeItems.filter((i) => i.category === "timeline");

  async function handleSaveTerms() {
    setSavingTerms(true);
    setTermsError(null);
    try {
      const response = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hourly_rate: Number(rateDraft) || project.hourly_rate,
          slack_channel_id: channelDraft.trim() || null,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update project settings.");
      }
      onProjectUpdated(data.project as Project);
      setIsEditingTerms(false);
    } catch (err) {
      setTermsError(
        err instanceof Error ? err.message : "Failed to update terms."
      );
    } finally {
      setSavingTerms(false);
    }
  }

  async function copyWebhookUrl() {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://your-domain.com";
    await navigator.clipboard.writeText(`${origin}/api/webhooks/slack`);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 2000);
  }

  return (
    <div className="space-y-4">
      {/* Contract Terms & Slack Binding */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Contract Truth Source
            </CardTitle>
            {!isEditingTerms ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => {
                  setRateDraft(String(project.hourly_rate));
                  setChannelDraft(project.slack_channel_id ?? "");
                  setTermsError(null);
                  setIsEditingTerms(true);
                }}
              >
                <Pencil className="h-3 w-3" />
                Edit
              </Button>
            ) : (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => setIsEditingTerms(false)}
                >
                  <X className="h-3 w-3" />
                </Button>
                <Button
                  type="button"
                  variant="emerald"
                  size="sm"
                  className="h-7 px-2.5 text-xs"
                  disabled={savingTerms}
                  onClick={handleSaveTerms}
                >
                  <Save className="h-3 w-3" />
                  Save
                </Button>
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {isEditingTerms ? (
            <div className="space-y-2.5">
              <div>
                <label className="text-[11px] font-medium text-slate-600">
                  Change-Order Rate ($/hr)
                </label>
                <Input
                  type="number"
                  min={1}
                  value={rateDraft}
                  onChange={(e) => setRateDraft(e.target.value)}
                  className="mt-1 h-8 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-600">
                  Slack Channel ID
                </label>
                <Input
                  value={channelDraft}
                  onChange={(e) => setChannelDraft(e.target.value)}
                  placeholder="e.g. C07NOVARETAIL"
                  className="mt-1 h-8 text-xs"
                />
              </div>
              {termsError && (
                <p className="text-xs text-rose-600">{termsError}</p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5">
                <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                  <DollarSign className="h-3 w-3 text-emerald-600" />
                  Hourly Rate
                </div>
                <p className="mt-1 text-base font-bold text-slate-900">
                  {formatCurrency(project.hourly_rate)}
                  <span className="text-xs font-normal text-slate-500">/hr</span>
                </p>
              </div>

              <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5">
                <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                  <Hash className="h-3 w-3 text-sky-600" />
                  Slack Watchdog
                </div>
                <div className="mt-1">
                  {project.slack_channel_id ? (
                    <Badge variant="sky" className="max-w-full truncate text-[11px]">
                      {project.slack_channel_id}
                    </Badge>
                  ) : (
                    <span className="text-xs text-slate-500">Unbound</span>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between rounded-lg border border-slate-200/70 bg-slate-50 px-2.5 py-1.5 text-[11px]">
            <span className="truncate font-mono text-slate-600">
              POST /api/webhooks/slack
            </span>
            <button
              type="button"
              onClick={copyWebhookUrl}
              className="ml-2 inline-flex shrink-0 items-center gap-1 font-medium text-slate-700 hover:text-slate-950"
            >
              {copiedWebhook ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" />
                  <span className="text-emerald-700">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy URL
                </>
              )}
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Included Deliverables */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <CardTitle className="text-sm">Included Deliverables</CardTitle>
            </div>
            <Badge variant="emerald">{deliverables.length}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {deliverables.length === 0 ? (
            <p className="text-xs text-slate-500">No deliverables extracted.</p>
          ) : (
            deliverables.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-2.5 rounded-lg border border-emerald-100 bg-emerald-50/30 p-2.5"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Explicit Exclusions */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 text-rose-600" />
              <CardTitle className="text-sm">Explicit Exclusions</CardTitle>
            </div>
            <Badge variant="rose">{exclusions.length}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {exclusions.length === 0 ? (
            <p className="text-xs text-slate-500">No explicit exclusions listed.</p>
          ) : (
            exclusions.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-rose-200/70 bg-rose-50/35 p-2.5"
              >
                <div className="flex items-center gap-1.5">
                  <Badge variant="rose" className="px-1.5 py-0 text-[10px]">
                    Excluded
                  </Badge>
                  <p className="text-xs font-semibold text-rose-950">
                    {item.title}
                  </p>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-rose-900/80">
                  {item.description}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Revision Limits & Timeline */}
      {(revisions.length > 0 || timelines.length > 0) && (
        <Card>
          <CardContent className="space-y-3 p-4">
            {revisions.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-amber-200/70 bg-amber-50/40 p-2.5"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                  <RotateCcw className="h-3.5 w-3.5 text-amber-700" />
                  {item.title}
                </div>
                <p className="mt-1 text-xs text-amber-900/80">
                  {item.description}
                </p>
              </div>
            ))}

            {timelines.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-slate-200 bg-slate-50 p-2.5"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <Clock className="h-3.5 w-3.5 text-slate-600" />
                  {item.title}
                </div>
                <p className="mt-1 text-xs text-slate-600">{item.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Raw SOW Collapsible */}
      {project.raw_sow_text && (
        <Card>
          <button
            type="button"
            onClick={() => setShowRawSow((prev) => !prev)}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 rounded-xl transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-slate-500" />
              View Raw Signed SOW Text
            </span>
            {showRawSow ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </button>
          {showRawSow && (
            <div className="border-t border-slate-100 p-4">
              <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-slate-600">
                {project.raw_sow_text}
              </pre>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
