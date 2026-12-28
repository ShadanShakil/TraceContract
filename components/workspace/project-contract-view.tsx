"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";
import type { Project, ProjectWithDetails } from "@/types";

interface ProjectContractViewProps {
  initialProject: ProjectWithDetails;
}

export function ProjectContractView({
  initialProject,
}: ProjectContractViewProps) {
  const router = useRouter();
  const [project, setProject] = React.useState<Project>(initialProject);
  const [showRawSow, setShowRawSow] = React.useState(false);
  const [isEditingTerms, setIsEditingTerms] = React.useState(false);
  const [rateDraft, setRateDraft] = React.useState(
    String(initialProject.hourly_rate)
  );
  const [channelDraft, setChannelDraft] = React.useState(
    initialProject.slack_channel_id ?? ""
  );
  const [savingTerms, setSavingTerms] = React.useState(false);
  const [termsError, setTermsError] = React.useState<string | null>(null);
  const [copiedWebhook, setCopiedWebhook] = React.useState(false);

  const deliverables = initialProject.scope_items.filter(
    (i) => i.category === "deliverable"
  );
  const exclusions = initialProject.scope_items.filter(
    (i) => i.category === "exclusion"
  );
  const revisions = initialProject.scope_items.filter(
    (i) => i.category === "revision_limit"
  );
  const timelines = initialProject.scope_items.filter(
    (i) => i.category === "timeline"
  );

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
      setProject(data.project as Project);
      setIsEditingTerms(false);
      router.refresh();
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
      typeof window !== "undefined"
        ? window.location.origin
        : "https://your-domain.com";
    await navigator.clipboard.writeText(`${origin}/api/webhooks/slack`);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 2000);
  }

  return (
    <div className="space-y-6">
      {/* Billing Terms & Slack Binding Bar */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <div>
            <CardTitle className="text-base">
              Billing Terms &amp; Slack Watchdog Binding
            </CardTitle>
            <CardDescription className="text-xs">
              Hourly Change-Order rate and live Slack channel connected to this
              Statement of Work.
            </CardDescription>
          </div>
          {!isEditingTerms ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setRateDraft(String(project.hourly_rate));
                setChannelDraft(project.slack_channel_id ?? "");
                setTermsError(null);
                setIsEditingTerms(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Terms
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsEditingTerms(false)}
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </Button>
              <Button
                type="button"
                variant="emerald"
                size="sm"
                disabled={savingTerms}
                onClick={handleSaveTerms}
              >
                <Save className="h-3.5 w-3.5" />
                Save Changes
              </Button>
            </div>
          )}
        </CardHeader>

        <CardContent>
          {isEditingTerms ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Change-Order Rate ($/hr)
                </label>
                <Input
                  type="number"
                  min={1}
                  value={rateDraft}
                  onChange={(e) => setRateDraft(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Bound Slack Channel ID
                </label>
                <Input
                  value={channelDraft}
                  onChange={(e) => setChannelDraft(e.target.value)}
                  placeholder="e.g. C07NOVARETAIL"
                />
              </div>
              {termsError && (
                <p className="text-xs font-medium text-rose-600 sm:col-span-2">
                  {termsError}
                </p>
              )}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
                  Hourly Change-Order Rate
                </div>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {formatCurrency(project.hourly_rate)}
                  <span className="text-xs font-normal text-slate-500">
                    {" "}
                    / hr
                  </span>
                </p>
              </div>

              <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Hash className="h-3.5 w-3.5 text-sky-600" />
                  Slack Watchdog Channel
                </div>
                <div className="mt-2">
                  {project.slack_channel_id ? (
                    <Badge variant="sky">{project.slack_channel_id}</Badge>
                  ) : (
                    <Badge variant="outline">Simulator Only (Unbound)</Badge>
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
                <span className="text-xs font-medium text-slate-500">
                  Slack Events Endpoint
                </span>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <code className="truncate text-xs text-slate-700">
                    /api/webhooks/slack
                  </code>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs shrink-0"
                    onClick={copyWebhookUrl}
                  >
                    {copiedWebhook ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Spacious 2-Column Scope Boundaries */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Included Deliverables */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <CardTitle className="text-base">
                  Included Deliverables
                </CardTitle>
              </div>
              <Badge variant="emerald">{deliverables.length}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {deliverables.length === 0 ? (
              <p className="text-xs text-slate-500">
                No deliverables extracted.
              </p>
            ) : (
              deliverables.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-3 rounded-lg border border-emerald-100 bg-emerald-50/30 p-3.5"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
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
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-rose-600" />
                <CardTitle className="text-base">Explicit Exclusions</CardTitle>
              </div>
              <Badge variant="rose">{exclusions.length}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {exclusions.length === 0 ? (
              <p className="text-xs text-slate-500">
                No explicit exclusions listed.
              </p>
            ) : (
              exclusions.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-rose-200/70 bg-rose-50/35 p-3.5"
                >
                  <div className="flex items-center gap-2">
                    <Badge variant="rose" className="px-1.5 py-0 text-[10px]">
                      Out of Scope
                    </Badge>
                    <p className="text-sm font-semibold text-rose-950">
                      {item.title}
                    </p>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-rose-900/80">
                    {item.description}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Revision Limits & Delivery Timeline */}
      {(revisions.length > 0 || timelines.length > 0) && (
        <div className="grid gap-6 md:grid-cols-2">
          {revisions.map((item) => (
            <Card key={item.id} className="border-amber-200/80 bg-amber-50/30">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm text-amber-950">
                  <RotateCcw className="h-4 w-4 text-amber-700" />
                  {item.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs leading-relaxed text-amber-900/90">
                  {item.description}
                </p>
              </CardContent>
            </Card>
          ))}

          {timelines.map((item) => (
            <Card key={item.id}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm text-slate-900">
                  <Clock className="h-4 w-4 text-slate-600" />
                  {item.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Expandable Raw SOW Text */}
      {project.raw_sow_text && (
        <Card>
          <button
            type="button"
            onClick={() => setShowRawSow((prev) => !prev)}
            className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50 rounded-xl transition-colors"
          >
            <span className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-slate-500" />
              Raw Signed Statement of Work Text
            </span>
            {showRawSow ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </button>
          {showRawSow && (
            <div className="border-t border-slate-100 p-5">
              <pre className="max-h-96 overflow-y-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-600">
                {project.raw_sow_text}
              </pre>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
