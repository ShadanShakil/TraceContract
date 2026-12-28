import type { Metadata } from "next";
import { Sidebar } from "@/components/layout/sidebar";
import { getAIEngineMode } from "@/lib/ai/provider";
import { getDashboardOverview, getStorageMode } from "@/lib/db/repository";
import "./globals.css";

export const metadata: Metadata = {
  title: "TraceContract — AI Scope-Creep Detection & Change-Order Governance",
  description:
    "Protect agency revenue by monitoring live client messages against your signed Statement of Work and auto-drafting collaborative Change Orders.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [{ kpis, projects }, storageMode, aiMode] = await Promise.all([
    getDashboardOverview(),
    Promise.resolve(getStorageMode()),
    Promise.resolve(getAIEngineMode()),
  ]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50/80 text-slate-900">
        <Sidebar
          projects={projects}
          pendingAlertsCount={kpis.pending_alerts_count}
          aiMode={aiMode}
          storageMode={storageMode}
        />
        <div className="lg:pl-64">
          <main className="mx-auto max-w-6xl px-4 py-7 sm:px-8 lg:px-10">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
