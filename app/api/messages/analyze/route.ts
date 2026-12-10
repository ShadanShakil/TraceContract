import { NextResponse } from "next/server";
import { AnalyzeMessageRequestSchema } from "@/lib/ai/schemas";
import { analyzeClientMessage } from "@/lib/ai/scope-analyzer";
import { createScopeAlert, getProjectById } from "@/lib/db/repository";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsedInput = AnalyzeMessageRequestSchema.safeParse(body);

    if (!parsedInput.success) {
      return NextResponse.json(
        {
          error: "Invalid message payload",
          details: parsedInput.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { projectId, message, senderName, source } = parsedInput.data;
    const project = await getProjectById(projectId);

    if (!project) {
      return NextResponse.json(
        { error: `Project "${projectId}" was not found.` },
        { status: 404 }
      );
    }

    const analysis = await analyzeClientMessage({
      project,
      scopeItems: project.scope_items,
      message,
      senderName,
    });

    const alert = await createScopeAlert({
      project_id: project.id,
      source,
      sender_name: senderName || `${project.client_name} Contact`,
      client_message: message,
      is_scope_creep: analysis.is_scope_creep,
      confidence_score: analysis.confidence_score,
      contract_gap_reasoning: analysis.contract_gap_reasoning,
      estimated_hours: analysis.estimated_hours,
      calculated_cost: analysis.calculated_cost,
      suggested_reply: analysis.suggested_reply,
      status: analysis.is_scope_creep ? "pending" : "dismissed",
    });

    return NextResponse.json(
      {
        alert,
        engine: analysis.engine,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/messages/analyze] Error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to analyze client message.",
      },
      { status: 500 }
    );
  }
}
