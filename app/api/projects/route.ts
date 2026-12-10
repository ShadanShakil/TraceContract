import { NextResponse } from "next/server";
import { CreateProjectRequestSchema } from "@/lib/ai/schemas";
import {
  createProjectWithScope,
  getDashboardOverview,
} from "@/lib/db/repository";

export const runtime = "nodejs";

export async function GET() {
  try {
    const overview = await getDashboardOverview();
    return NextResponse.json(overview);
  } catch (err) {
    console.error("[GET /api/projects] Error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to fetch projects.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = CreateProjectRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid project payload",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const project = await createProjectWithScope({
      name: input.name,
      client_name: input.clientName,
      hourly_rate: input.hourlyRate,
      slack_channel_id: input.slackChannelId || null,
      raw_sow_text: input.rawSowText,
      deliverables: input.deliverables,
      exclusions: input.exclusions,
      revision_limit: input.revisionLimit,
      timeline_summary: input.timelineSummary,
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/projects] Error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to create project.",
      },
      { status: 400 }
    );
  }
}
