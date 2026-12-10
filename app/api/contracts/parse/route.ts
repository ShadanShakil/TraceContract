import { NextResponse } from "next/server";
import { parseContractText } from "@/lib/ai/contract-parser";
import { extractTextFromPdfBuffer } from "@/lib/pdf/extract";
import { createProjectWithScope } from "@/lib/db/repository";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") ?? "";

    let rawText = "";
    let projectName = "";
    let clientName = "";
    let hourlyRate = 60;
    let slackChannelId: string | null = null;
    let previewOnly = false;
    let sourceType: "pdf" | "text" = "text";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      const textField = formData.get("text");

      projectName = String(formData.get("projectName") ?? "").trim();
      clientName = String(formData.get("clientName") ?? "").trim();
      const rateRaw = Number(formData.get("hourlyRate") ?? 60);
      hourlyRate = Number.isFinite(rateRaw) && rateRaw > 0 ? rateRaw : 60;
      const channelRaw = String(formData.get("slackChannelId") ?? "").trim();
      slackChannelId = channelRaw || null;
      previewOnly = String(formData.get("previewOnly") ?? "false") === "true";

      if (file instanceof File && file.size > 0) {
        const buffer = await file.arrayBuffer();
        rawText = await extractTextFromPdfBuffer(buffer);
        sourceType = "pdf";
      } else if (typeof textField === "string" && textField.trim().length > 0) {
        rawText = textField.trim();
        sourceType = "text";
      } else {
        return NextResponse.json(
          { error: "Please attach a SOW PDF file or paste contract text." },
          { status: 400 }
        );
      }
    } else {
      const body = (await request.json()) as {
        text?: string;
        projectName?: string;
        clientName?: string;
        hourlyRate?: number;
        slackChannelId?: string | null;
        previewOnly?: boolean;
      };

      rawText = String(body.text ?? "").trim();
      projectName = String(body.projectName ?? "").trim();
      clientName = String(body.clientName ?? "").trim();
      const rateRaw = Number(body.hourlyRate ?? 60);
      hourlyRate = Number.isFinite(rateRaw) && rateRaw > 0 ? rateRaw : 60;
      slackChannelId = body.slackChannelId?.trim() || null;
      previewOnly = Boolean(body.previewOnly);
    }

    if (rawText.length < 20) {
      return NextResponse.json(
        { error: "Contract text must be at least 20 characters long." },
        { status: 400 }
      );
    }

    const { parsed, engine } = await parseContractText(rawText);

    // If caller only wants to preview & edit extracted badges before persisting
    if (previewOnly) {
      return NextResponse.json({
        parsed,
        rawSowText: rawText,
        sourceType,
        engine,
      });
    }

    const finalProjectName =
      projectName || parsed.suggested_project_name || "Untitled SOW Project";
    const finalClientName =
      clientName || parsed.suggested_client_name || "Client";
    const finalRate =
      hourlyRate > 0 ? hourlyRate : parsed.suggested_hourly_rate ?? 60;

    const project = await createProjectWithScope({
      name: finalProjectName,
      client_name: finalClientName,
      hourly_rate: finalRate,
      slack_channel_id: slackChannelId,
      raw_sow_text: rawText,
      deliverables: parsed.deliverables,
      exclusions: parsed.exclusions,
      revision_limit: parsed.revision_limit,
      timeline_summary: parsed.timeline_summary,
    });

    return NextResponse.json(
      {
        project,
        parsed,
        engine,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/contracts/parse] Error:", err);
    const message =
      err instanceof Error ? err.message : "Failed to parse contract.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
