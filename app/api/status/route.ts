import { NextResponse } from "next/server";
import { BackendMode } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const analyticsUrl = process.env.N8N_ANALYTICS_WEBHOOK_URL?.trim();
  const classifyUrl = process.env.N8N_CLASSIFY_WEBHOOK_URL?.trim();
  const secretConfigured = Boolean(process.env.N8N_WEBHOOK_SECRET?.trim());
  let backendReachable = false;

  if (analyticsUrl) {
    try {
      const response = await fetch(analyticsUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(secretConfigured ? { "x-webhook-secret": process.env.N8N_WEBHOOK_SECRET as string } : {}),
        },
        body: JSON.stringify({ question: "Connection status check", category: "all", period: "all" }),
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      backendReachable = response.ok;
    } catch {
      backendReachable = false;
    }
  }

  let mode: BackendMode = "demo";
  if (backendReachable && classifyUrl) mode = "live";
  else if (analyticsUrl || classifyUrl) mode = "hybrid";

  return NextResponse.json({
    demoMode: mode !== "live",
    analyticsWebhookConfigured: Boolean(analyticsUrl),
    classifyWebhookConfigured: Boolean(classifyUrl),
    secretConfigured,
    backendReachable,
    mode,
  });
}
