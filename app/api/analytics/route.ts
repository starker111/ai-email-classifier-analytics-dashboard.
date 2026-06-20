import { NextRequest, NextResponse } from "next/server";
import { buildSummary, normalizeN8nEmails } from "@/lib/analytics";
import { demoEmails } from "@/lib/demo-data";

export async function GET(request: NextRequest) {
  const webhookUrl = process.env.N8N_ANALYTICS_WEBHOOK_URL;

  if (!webhookUrl) {
    return NextResponse.json({
      success: true,
      source: "demo",
      summary: buildSummary(demoEmails),
      emails: demoEmails,
    });
  }

  try {
    const category = request.nextUrl.searchParams.get("category") || "all";
    const period = request.nextUrl.searchParams.get("period") || "all";
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.N8N_WEBHOOK_SECRET
          ? { "x-webhook-secret": process.env.N8N_WEBHOOK_SECRET }
          : {}),
      },
      body: JSON.stringify({
        question: "Return email analytics for the dashboard",
        category,
        period,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      throw new Error(`n8n returned ${response.status}`);
    }

    const payload: unknown = await response.json();
    const emails = normalizeN8nEmails(payload);
    return NextResponse.json({
      success: true,
      source: "n8n",
      summary: buildSummary(emails),
      emails,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        source: "demo",
        fallback: true,
        message:
          error instanceof Error
            ? error.message
            : "The analytics integration is unavailable.",
        summary: buildSummary(demoEmails),
        emails: demoEmails,
      },
      { status: 200 },
    );
  }
}
