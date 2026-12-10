import { after, NextResponse } from "next/server";
import { verifySlackSignature } from "@/lib/slack/verify";
import { postSlackScopeAlert } from "@/lib/slack/client";
import {
  createScopeAlert,
  getProjectBySlackChannelId,
} from "@/lib/db/repository";
import { analyzeClientMessage } from "@/lib/ai/scope-analyzer";

export const runtime = "nodejs";

interface SlackEventPayload {
  type: string;
  challenge?: string;
  event?: {
    type?: string;
    subtype?: string;
    bot_id?: string;
    channel?: string;
    user?: string;
    text?: string;
    ts?: string;
  };
}

export async function POST(request: Request) {
  const rawBody = await request.text();

  let payload: SlackEventPayload;
  try {
    payload = JSON.parse(rawBody) as SlackEventPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // 1. Handle Slack Events API URL verification challenge immediately
  if (payload.type === "url_verification" && payload.challenge) {
    return NextResponse.json({ challenge: payload.challenge });
  }

  // 2. Verify X-Slack-Signature (HMAC-SHA256)
  const verification = verifySlackSignature({
    rawBody,
    timestamp: request.headers.get("x-slack-request-timestamp"),
    signature: request.headers.get("x-slack-signature"),
  });

  if (!verification.valid) {
    return NextResponse.json(
      { error: verification.reason || "Unauthorized Slack signature" },
      { status: 401 }
    );
  }

  // 3. Process event callbacks asynchronously so Slack receives 200 OK within 3s
  if (payload.type === "event_callback" && payload.event) {
    const event = payload.event;

    // Ignore bot messages and non-message edits/subtypes to prevent infinite loops
    const isBotMessage =
      event.subtype === "bot_message" ||
      Boolean(event.bot_id) ||
      Boolean(event.subtype);

    if (event.type !== "message" || isBotMessage) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const channelId = event.channel?.trim();
    const messageText = event.text?.trim();
    const senderLabel = event.user ? `Slack User (${event.user})` : "Slack Client";

    if (!channelId || !messageText) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    after(async () => {
      try {
        const project = await getProjectBySlackChannelId(channelId);
        if (!project) {
          console.info(
            `[Slack Webhook] No TraceContract project bound to channel ${channelId}.`
          );
          return;
        }

        const analysis = await analyzeClientMessage({
          project,
          scopeItems: project.scope_items,
          message: messageText,
          senderName: senderLabel,
        });

        const alert = await createScopeAlert({
          project_id: project.id,
          source: "slack",
          sender_name: senderLabel,
          client_message: messageText,
          is_scope_creep: analysis.is_scope_creep,
          confidence_score: analysis.confidence_score,
          contract_gap_reasoning: analysis.contract_gap_reasoning,
          estimated_hours: analysis.estimated_hours,
          calculated_cost: analysis.calculated_cost,
          suggested_reply: analysis.suggested_reply,
          status: analysis.is_scope_creep ? "pending" : "dismissed",
        });

        if (alert.is_scope_creep) {
          await postSlackScopeAlert({
            channelId,
            project,
            alert,
          });
        }
      } catch (err) {
        console.error("[Slack Webhook] Background scope analysis failed:", err);
      }
    });

    return NextResponse.json({ ok: true, queued: true });
  }

  return NextResponse.json({ ok: true });
}
