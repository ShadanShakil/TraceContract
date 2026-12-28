"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertFeedPanel } from "@/components/workspace/alert-feed-panel";
import type { ScopeAlert } from "@/types";

interface ProjectAlertsViewProps {
  initialAlerts: ScopeAlert[];
  hourlyRate: number;
}

export function ProjectAlertsView({
  initialAlerts,
  hourlyRate,
}: ProjectAlertsViewProps) {
  const router = useRouter();
  const [alerts, setAlerts] = React.useState<ScopeAlert[]>(initialAlerts);

  function handleAlertUpdated(updatedAlert: ScopeAlert) {
    setAlerts((prev) =>
      prev.map((a) => (a.id === updatedAlert.id ? updatedAlert : a))
    );
    router.refresh();
  }

  return (
    <AlertFeedPanel
      alerts={alerts}
      hourlyRate={hourlyRate}
      onAlertUpdated={handleAlertUpdated}
    />
  );
}
