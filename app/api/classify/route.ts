import { NextRequest, NextResponse } from "next/server";
import { classifyEmail } from "@/lib/classifier";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      sender?: string;
      subject?: string;
      body?: string;
    };

    if (!body.body?.trim()) {
      return NextResponse.json(
        { success: false, message: "Email body is required." },
        { status: 400 },
      );
    }

    const webhookUrl = process.env.N8N_CLASSIFY_WEBHOOK_URL;
    if (webhookUrl) {
      try {
        const response = await fetch(webhookUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(process.env.N8N_WEBHOOK_SECRET
              ? { "x-webhook-secret": process.env.N8N_WEBHOOK_SECRET }
              : {}),
          },
          body: JSON.stringify(body),
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });

        if (response.ok) {
          const payload = await response.json();
          return NextResponse.json({
            success: true,
            source: "n8n",
            email: payload.email || payload,
          });
        }
      } catch {
        // The public product must remain usable when private n8n is offline.
      }
    }

    return NextResponse.json({
      success: true,
      source: "demo",
      email: classifyEmail({
        sender: body.sender,
        subject: body.subject,
        body: body.body,
      }, undefined, "PASTE-SESSION"),
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Unable to classify this email." },
      { status: 500 },
    );
  }
}
