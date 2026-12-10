import { NextResponse } from "next/server";
import { UpdateAlertRequestSchema } from "@/lib/ai/schemas";
import { updateScopeAlert } from "@/lib/db/repository";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = UpdateAlertRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid alert update payload",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const updated = await updateScopeAlert(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Alert not found." }, { status: 404 });
    }

    return NextResponse.json({ alert: updated });
  } catch (err) {
    console.error("[PATCH /api/alerts/[id]] Error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to update scope alert.",
      },
      { status: 400 }
    );
  }
}
