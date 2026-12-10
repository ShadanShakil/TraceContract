import { NextResponse } from "next/server";
import { getAIEngineMode } from "@/lib/ai/provider";
import { getStorageMode } from "@/lib/db/repository";
import { isSlackSecretConfigured } from "@/lib/slack/verify";
import type { SystemHealthInfo } from "@/types";

export const runtime = "nodejs";

export async function GET() {
  const health: SystemHealthInfo = {
    storageMode: getStorageMode(),
    aiMode: getAIEngineMode(),
    slackConfigured: isSlackSecretConfigured(),
  };

  return NextResponse.json(health);
}
