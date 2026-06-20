import { AnalyticsSummary, ClassifiedEmail } from "@/lib/types";

export function buildSummary(emails: ClassifiedEmail[]): AnalyticsSummary {
  const sum = emails.reduce(
    (result, email) => {
      result[email.category] += 1;
      if (email.priority === "high" || email.priority === "critical") result.highPriority += 1;
      result.confidence += email.confidence;
      return result;
    },
    {
      inquiry: 0,
      complaint: 0,
      booking: 0,
      random: 0,
      highPriority: 0,
      confidence: 0,
    },
  );

  return {
    total: emails.length,
    inquiry: sum.inquiry,
    complaint: sum.complaint,
    booking: sum.booking,
    random: sum.random,
    highPriority: sum.highPriority,
    averageConfidence: emails.length ? sum.confidence / emails.length : 0,
    timeSavedHours: Number(((emails.length * 2.5) / 60).toFixed(1)),
  };
}

export function normalizeN8nEmails(payload: unknown): ClassifiedEmail[] {
  const object = Array.isArray(payload) ? payload[0] : payload;
  if (!object || typeof object !== "object") return [];

  const candidate = object as { emails?: unknown };
  const rows = Array.isArray(candidate.emails) ? candidate.emails : [];

  return rows.map((row, index) => {
    const item = row as Record<string, unknown>;
    const categoryValue = String(item.category || "random").toLowerCase();
    const category = ["inquiry", "complaint", "booking", "random"].includes(
      categoryValue,
    )
      ? (categoryValue as ClassifiedEmail["category"])
      : "random";

    return {
      id: String(item.id || item.message_id || `n8n-${index}`),
      sender: String(item.sender || item.from || "Unknown sender"),
      subject: String(item.subject || "No subject"),
      body: String(item.body || item.preview || "Body is not stored in analytics."),
      preview: String(item.preview || item.body || "Body is not stored in analytics.").slice(0, 150),
      category,
      confidence: Number(item.confidence || 0),
      reason: String(item.reason || "Classified by the connected workflow."),
      suggested_action: String(
        item.suggested_action || item.action || "Review manually",
      ),
      priority: ["critical", "high", "medium", "low"].includes(String(item.priority))
        ? item.priority as ClassifiedEmail["priority"]
        : "medium",
      sentiment:
        item.sentiment === "positive" || item.sentiment === "negative"
          ? item.sentiment
          : "neutral",
      timestamp: String(item.timestamp || new Date().toISOString()),
      run_id: String(item.run_id || "N8N-LIVE"),
      suggested_reply: String(
        item.suggested_reply ||
          "Reply from your approved customer communication workflow.",
      ),
      why_it_matters: String(
        item.why_it_matters ||
          "This email contributes to the team’s operational workload and response metrics.",
      ),
    };
  });
}
