"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  FileUp,
  Hash,
  Loader2,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SAMPLE_SAAS_CONTRACT_TEXT } from "@/lib/db/seed-data";
import { cn } from "@/lib/utils";
import type { ParsedContractResult, ParsedScopeDraftItem } from "@/types";

export function ContractIngestionForm() {
  const router = useRouter();

  // Project metadata
  const [projectName, setProjectName] = React.useState("");
  const [clientName, setClientName] = React.useState("");
  const [hourlyRate, setHourlyRate] = React.useState("75");
  const [slackChannelId, setSlackChannelId] = React.useState("");

  // Source input state
  const [inputTab, setInputTab] = React.useState<"pdf" | "text">("pdf");
  const [pdfFile, setPdfFile] = React.useState<File | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [sowText, setSowText] = React.useState("");

  // Extracted scope draft (editable before saving)
  const [extracted, setExtracted] = React.useState<ParsedContractResult | null>(
    null
  );
  const [rawExtractedText, setRawExtractedText] = React.useState("");
  const [parseEngine, setParseEngine] = React.useState<string | null>(null);

  // Loading & error states
  const [isParsing, setIsParsing] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  function handleLoadSample() {
    setInputTab("text");
    setPdfFile(null);
    setProjectName("Vantage Analytics B2B SaaS Portal");
    setClientName("Vantage Metrics Inc.");
    setHourlyRate("85");
    setSlackChannelId("C08VANTAGE");
    setSowText(SAMPLE_SAAS_CONTRACT_TEXT);
    setExtracted(null);
    setError(null);
  }

  function handleFileSelected(file: File | null) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid PDF file (.pdf).");
      return;
    }
    setError(null);
    setPdfFile(file);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    handleFileSelected(file);
  }

  async function handleExtractScope(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (inputTab === "pdf" && !pdfFile) {
      setError("Please upload a Statement of Work PDF or switch to Paste Text.");
      return;
    }
    if (inputTab === "text" && sowText.trim().length < 20) {
      setError("Please paste at least 20 characters of SOW contract text.");
      return;
    }

    setIsParsing(true);
    try {
      let response: Response;

      if (inputTab === "pdf" && pdfFile) {
        const formData = new FormData();
        formData.append("file", pdfFile);
        formData.append("projectName", projectName);
        formData.append("clientName", clientName);
        formData.append("hourlyRate", hourlyRate);
        formData.append("slackChannelId", slackChannelId);
        formData.append("previewOnly", "true");

        response = await fetch("/api/contracts/parse", {
          method: "POST",
          body: formData,
        });
      } else {
        response = await fetch("/api/contracts/parse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: sowText,
            projectName,
            clientName,
            hourlyRate: Number(hourlyRate) || 60,
            slackChannelId: slackChannelId || null,
            previewOnly: true,
          }),
        });
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Contract parsing failed.");
      }

      const parsed = data.parsed as ParsedContractResult;
      setExtracted(parsed);
      setRawExtractedText(String(data.rawSowText ?? sowText));
      setParseEngine(String(data.engine ?? "local-heuristic"));

      if (!projectName.trim() && parsed.suggested_project_name) {
        setProjectName(parsed.suggested_project_name);
      }
      if (!clientName.trim() && parsed.suggested_client_name) {
        setClientName(parsed.suggested_client_name);
      }
      if (parsed.suggested_hourly_rate && (!hourlyRate || hourlyRate === "75")) {
        setHourlyRate(String(parsed.suggested_hourly_rate));
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to parse Statement of Work."
      );
    } finally {
      setIsParsing(false);
    }
  }

  function updateItem(
    listKey: "deliverables" | "exclusions",
    index: number,
    field: keyof ParsedScopeDraftItem,
    value: string
  ) {
    if (!extracted) return;
    const next = [...extracted[listKey]];
    next[index] = { ...next[index], [field]: value };
    setExtracted({ ...extracted, [listKey]: next });
  }

  function removeItem(listKey: "deliverables" | "exclusions", index: number) {
    if (!extracted) return;
    const next = extracted[listKey].filter((_, i) => i !== index);
    setExtracted({ ...extracted, [listKey]: next });
  }

  function addItem(listKey: "deliverables" | "exclusions") {
    if (!extracted) return;
    setExtracted({
      ...extracted,
      [listKey]: [
        ...extracted[listKey],
        {
          title:
            listKey === "deliverables" ? "New Deliverable" : "New Exclusion",
          description: "",
        },
      ],
    });
  }

  async function handleSaveProject() {
    if (!extracted) return;
    setError(null);

    if (!projectName.trim() || !clientName.trim()) {
      setError("Please enter both Project Name and Client Name before saving.");
      return;
    }

    const cleanDeliverables = extracted.deliverables
      .filter((d) => d.title.trim().length > 0)
      .map((d) => ({
        title: d.title.trim(),
        description: d.description.trim() || d.title.trim(),
      }));

    if (cleanDeliverables.length === 0) {
      setError("Include at least one deliverable before activating the watchdog.");
      return;
    }

    const cleanExclusions = extracted.exclusions
      .filter((e) => e.title.trim().length > 0)
      .map((e) => ({
        title: e.title.trim(),
        description: e.description.trim() || e.title.trim(),
      }));

    setIsSaving(true);
    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: projectName.trim(),
          clientName: clientName.trim(),
          hourlyRate: Number(hourlyRate) || 60,
          slackChannelId: slackChannelId.trim() || null,
          rawSowText: rawExtractedText || sowText,
          deliverables: cleanDeliverables,
          exclusions: cleanExclusions,
          revisionLimit: extracted.revision_limit,
          timelineSummary: extracted.timeline_summary,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to save project.");
      }

      router.push(`/projects/${data.project.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save project.");
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Step 1: Project Metadata + SOW Ingestion */}
      <form onSubmit={handleExtractScope} className="grid gap-6 lg:grid-cols-12">
        {/* Project Details */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>1. Project &amp; Billing Terms</CardTitle>
            <CardDescription>
              Used to calculate Change-Order quotes and link live Slack channels.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="projectName">Project Name</Label>
              <Input
                id="projectName"
                placeholder="e.g. Vantage Analytics B2B Portal"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                required={!extracted}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="clientName">Client Organization</Label>
              <Input
                id="clientName"
                placeholder="e.g. Vantage Metrics Inc."
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                required={!extracted}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="hourlyRate">Hourly Rate ($/hr)</Label>
                <Input
                  id="hourlyRate"
                  type="number"
                  min={1}
                  step="1"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="slackChannelId">Slack Channel ID</Label>
                <div className="relative">
                  <Hash className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    id="slackChannelId"
                    className="pl-8"
                    placeholder="C08CLIENT (opt)"
                    value={slackChannelId}
                    onChange={(e) => setSlackChannelId(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              <p className="font-medium text-slate-800">
                Need a contract to test right now?
              </p>
              <p className="mt-0.5 text-slate-500">
                Load a complete B2B SaaS Statement of Work with deliverables,
                explicit exclusions, and revision limits in one click.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleLoadSample}
                className="mt-2.5 w-full"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                Load Sample SaaS Contract
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* SOW Upload / Paste */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>2. Statement of Work (SOW) Source</CardTitle>
              <CardDescription>
                Upload a signed PDF or paste contract text for AI scope extraction.
              </CardDescription>
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setInputTab("pdf")}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  inputTab === "pdf"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <FileUp className="h-3.5 w-3.5" />
                Upload PDF
              </button>
              <button
                type="button"
                onClick={() => setInputTab("text")}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  inputTab === "text"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <FileText className="h-3.5 w-3.5" />
                Paste SOW Text
              </button>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {inputTab === "pdf" ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 text-center transition-colors",
                  isDragging
                    ? "border-emerald-500 bg-emerald-50/50"
                    : pdfFile
                      ? "border-emerald-300 bg-emerald-50/30"
                      : "border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-slate-50"
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) =>
                    handleFileSelected(e.target.files?.[0] ?? null)
                  }
                />
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm border border-slate-200">
                  <Upload className="h-5 w-5 text-slate-700" />
                </div>
                {pdfFile ? (
                  <>
                    <p className="mt-3 text-sm font-semibold text-emerald-800">
                      {pdfFile.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {(pdfFile.size / 1024).toFixed(1)} KB &bull; Ready for PDF
                      text extraction
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-3 text-sm font-semibold text-slate-900">
                      Drag &amp; drop your signed SOW PDF here
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      or click to browse &bull; Supports digital PDFs up to 10 MB
                    </p>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="sowText">Statement of Work Text</Label>
                <Textarea
                  id="sowText"
                  rows={10}
                  className="font-mono text-xs leading-relaxed"
                  placeholder="Paste the Statement of Work including Included Deliverables, Explicit Exclusions, Revision Limits, and Timeline..."
                  value={sowText}
                  onChange={(e) => setSowText(e.target.value)}
                />
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <p className="text-xs text-slate-500">
                AI extracts editable Deliverables, Exclusions &amp; Revision
                Limits before saving.
              </p>
              <Button type="submit" disabled={isParsing} size="lg">
                {isParsing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Parsing Contract...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Extract Scope Boundaries
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* Live Parsing Skeleton */}
      {isParsing && (
        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardContent className="flex items-center gap-3 py-5">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-700" />
            <div>
              <p className="text-sm font-semibold text-emerald-950">
                Analyzing Statement of Work with strict Zod schema...
              </p>
              <p className="text-xs text-emerald-700">
                Identifying included deliverables, explicit exclusions, revision
                caps, and milestone timeline.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Editable Extracted Scope Review */}
      {extracted && !isParsing && (
        <Card className="border-slate-300 shadow-sm">
          <CardHeader className="border-b border-slate-100 bg-slate-50/60">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle className="text-lg">
                    3. Review &amp; Edit Extracted Scope Truth Source
                  </CardTitle>
                  <Badge variant="emerald">
                    {parseEngine === "local-heuristic"
                      ? "Parsed via Local Engine"
                      : `Parsed via ${parseEngine}`}
                  </Badge>
                </div>
                <CardDescription className="mt-1">
                  Fine-tune deliverables and explicit exclusions before
                  activating the real-time Scope Watchdog.
                </CardDescription>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setExtracted(null)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </Button>
                <Button
                  type="button"
                  variant="emerald"
                  onClick={handleSaveProject}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Activating Watchdog...
                    </>
                  ) : (
                    <>
                      Save &amp; Activate Watchdog
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6 pt-6">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Deliverables Column */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <h3 className="text-sm font-semibold text-slate-900">
                      Included Deliverables ({extracted.deliverables.length})
                    </h3>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addItem("deliverables")}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {extracted.deliverables.map((item, idx) => (
                    <div
                      key={`del-${idx}`}
                      className="rounded-lg border border-emerald-200/80 bg-emerald-50/30 p-3 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <Badge variant="emerald" className="shrink-0">
                          In-Scope
                        </Badge>
                        <Input
                          value={item.title}
                          onChange={(e) =>
                            updateItem("deliverables", idx, "title", e.target.value)
                          }
                          className="h-8 bg-white font-medium text-xs"
                          placeholder="Deliverable title"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 shrink-0 text-slate-400 hover:text-rose-600"
                          onClick={() => removeItem("deliverables", idx)}
                          aria-label="Remove deliverable"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <Textarea
                        rows={2}
                        value={item.description}
                        onChange={(e) =>
                          updateItem(
                            "deliverables",
                            idx,
                            "description",
                            e.target.value
                          )
                        }
                        className="min-h-[54px] bg-white text-xs"
                        placeholder="Deliverable scope details..."
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Exclusions Column */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-rose-600" />
                    <h3 className="text-sm font-semibold text-slate-900">
                      Explicit Exclusions ({extracted.exclusions.length})
                    </h3>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addItem("exclusions")}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {extracted.exclusions.map((item, idx) => (
                    <div
                      key={`ex-${idx}`}
                      className="rounded-lg border border-rose-200/80 bg-rose-50/30 p-3 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <Badge variant="rose" className="shrink-0">
                          Out-of-Scope
                        </Badge>
                        <Input
                          value={item.title}
                          onChange={(e) =>
                            updateItem("exclusions", idx, "title", e.target.value)
                          }
                          className="h-8 bg-white font-medium text-xs"
                          placeholder="Exclusion title"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 shrink-0 text-slate-400 hover:text-rose-600"
                          onClick={() => removeItem("exclusions", idx)}
                          aria-label="Remove exclusion"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <Textarea
                        rows={2}
                        value={item.description}
                        onChange={(e) =>
                          updateItem(
                            "exclusions",
                            idx,
                            "description",
                            e.target.value
                          )
                        }
                        className="min-h-[54px] bg-white text-xs"
                        placeholder="Explicit exclusion boundary..."
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Revision Limits & Timeline */}
            <div className="grid gap-4 border-t border-slate-100 pt-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="revisionLimit" className="flex items-center gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5 text-amber-600" />
                  Revision Limit Summary
                </Label>
                <Textarea
                  id="revisionLimit"
                  rows={2}
                  value={extracted.revision_limit}
                  onChange={(e) =>
                    setExtracted({ ...extracted, revision_limit: e.target.value })
                  }
                  className="text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="timelineSummary" className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-600" />
                  Timeline Summary
                </Label>
                <Textarea
                  id="timelineSummary"
                  rows={2}
                  value={extracted.timeline_summary}
                  onChange={(e) =>
                    setExtracted({
                      ...extracted,
                      timeline_summary: e.target.value,
                    })
                  }
                  className="text-xs"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
