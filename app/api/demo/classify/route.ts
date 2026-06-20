import { NextResponse } from "next/server";
import { generateDemoRun } from "@/lib/demo-data";
import { buildSummary } from "@/lib/analytics";

export async function POST(request: Request) {
  let runNumber = 1;
  try {
    const payload = await request.json() as { runNumber?: number };
    runNumber = Math.max(1, Number(payload.runNumber) || 1);
  } catch {
    // A body is optional.
  }
  const run = generateDemoRun(runNumber);
  return NextResponse.json({
    success: true,
    source: "demo",
    run,
    summary: buildSummary(run.emails),
    emails: run.emails,
  });
}
