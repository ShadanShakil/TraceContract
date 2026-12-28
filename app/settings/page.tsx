import { SettingsClient } from "@/components/settings/settings-client";
import { getAIEngineMode } from "@/lib/ai/provider";
import { getDashboardOverview, getStorageMode } from "@/lib/db/repository";
import { isSlackSecretConfigured } from "@/lib/slack/verify";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [{ projects }, aiMode, storageMode, slackConfigured] =
    await Promise.all([
      getDashboardOverview(),
      Promise.resolve(getAIEngineMode()),
      Promise.resolve(getStorageMode()),
      Promise.resolve(isSlackSecretConfigured()),
    ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Settings &amp; Integrations
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          System runtime status, AI provider mode, and Slack Events API webhook
          configuration.
        </p>
      </div>

      <SettingsClient
        aiMode={aiMode}
        storageMode={storageMode}
        slackConfigured={slackConfigured}
        projects={projects}
      />
    </div>
  );
}
