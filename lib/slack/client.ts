import { formatCurrency } from "@/lib/utils";
import type { Project, ScopeAlert } from "@/types";

interface SlackApiResponse {
  ok: boolean;
  error?: string;
}

/**
 * Posts a private ephemeral scope-creep alert (if SLACK_PM_USER_ID is configured)
 * or falls back to a standard channel message via Slack Web API.
 */
export async function postSlackScopeAlert(params: {
  channelId: string;
  project: Project;
  alert: ScopeAlert;
}): Promise<{ delivered: boolean; reason?: string }> {
  const token = process.env.SLACK_BOT_TOKEN?.trim();
  if (!token || token.includes("your-slack-bot")) {
    return {
      delivered: false,
      reason: "SLACK_BOT_TOKEN not configured; alert saved in TraceContract dashboard only.",
    };
  }

  const pmUserId = process.env.SLACK_PM_USER_ID?.trim();
  const endpoint = pmUserId
    ? "https://slack.com/api/chat.postEphemeral"
    : "https://slack.com/api/chat.postMessage";

  const blocks = [
    {
      type: "header",
      text: {
        type: "plain_text",
        text: "TraceContract Scope-Creep Alert",
        emoji: true,
      },
    },
    {
      type: "section",
      fields: [
        {
          type: "mrkdwn",
          text: `*Project:*\n${params.project.name}`,
        },
        {
          type: "mrkdwn",
          text: `*Confidence:*\n${params.alert.confidence_score}% Out-of-Scope`,
        },
        {
          type: "mrkdwn",
          text: `*Est. Extra Effort:*\n${params.alert.estimated_hours} hrs @ ${formatCurrency(params.project.hourly_rate)}/hr`,
        },
        {
          type: "mrkdwn",
          text: `*Protected Revenue:*\n*${formatCurrency(params.alert.calculated_cost)}*`,
        },
      ],
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Client Message (${params.alert.sender_name || "Client"}):*\n> ${params.alert.client_message}`,
      },
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Contractual Gap:*\n${params.alert.contract_gap_reasoning || "Outside signed SOW boundaries."}`,
      },
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Suggested Change-Order Reply:*\n\`\`\`${params.alert.suggested_reply || ""}\`\`\``,
      },
    },
  ];

  const payload: Record<string, unknown> = {
    channel: params.channelId,
    text: `Scope creep detected on ${params.project.name}: est. ${params.alert.estimated_hours}h (${formatCurrency(params.alert.calculated_cost)})`,
    blocks,
  };

  if (pmUserId) {
    payload.user = pmUserId;
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const data = (await response.json()) as SlackApiResponse;
    if (!data.ok) {
      console.error("[TraceContract] Slack notification error:", data.error);
      return { delivered: false, reason: data.error };
    }

    return { delivered: true };
  } catch (err) {
    console.error("[TraceContract] Failed to call Slack Web API:", err);
    return {
      delivered: false,
      reason: err instanceof Error ? err.message : "Network error",
    };
  }
}
