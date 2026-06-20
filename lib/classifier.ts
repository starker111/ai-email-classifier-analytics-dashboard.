import {
  Classification,
  ClassifiedEmail,
  EmailCategory,
  EmailPriority,
  EmailSentiment,
} from "@/lib/types";

type Signal = { phrase: string; weight: number };

const signals: Record<EmailCategory, Signal[]> = {
  complaint: [
    ["refund", 4], ["payment failed", 4], ["escalation", 4], ["not working", 3],
    ["charged twice", 4], ["wrong", 2], ["error", 2], ["failed", 3],
    ["issue", 2], ["problem", 2], ["delay", 2], ["unhappy", 3],
    ["cancel", 2], ["support", 1], ["disappointed", 3], ["missing", 2],
  ].map(([phrase, weight]) => ({ phrase: String(phrase), weight: Number(weight) })),
  booking: [
    ["schedule", 3], ["book", 3], ["appointment", 4], ["meeting", 3],
    ["slot", 3], ["reserve", 4], ["confirm", 2], ["consultation", 4],
    ["calendar", 3], ["available time", 3], ["reschedule", 4], ["call", 1],
  ].map(([phrase, weight]) => ({ phrase: String(phrase), weight: Number(weight) })),
  inquiry: [
    ["pricing", 4], ["quotation", 4], ["quote", 3], ["details", 2],
    ["information", 2], ["availability", 2], ["how", 1], ["service", 2],
    ["plan", 2], ["features", 3], ["process", 2], ["requirement", 2],
    ["do you", 2], ["can you", 1], ["what", 1], ["integration", 2],
  ].map(([phrase, weight]) => ({ phrase: String(phrase), weight: Number(weight) })),
  random: [
    ["newsletter", 4], ["subscribe", 4], ["promotion", 4], ["digest", 4],
    ["announcement", 3], ["sale", 3], ["weekly update", 4], ["offer", 2],
    ["no action required", 4], ["unsubscribe", 5],
  ].map(([phrase, weight]) => ({ phrase: String(phrase), weight: Number(weight) })),
};

const urgentSignals: Signal[] = [
  { phrase: "urgent", weight: 4 },
  { phrase: "immediately", weight: 4 },
  { phrase: "payment failed", weight: 4 },
  { phrase: "escalation", weight: 4 },
  { phrase: "deadline", weight: 3 },
  { phrase: "refund", weight: 3 },
  { phrase: "interview", weight: 2 },
  { phrase: "today", weight: 2 },
  { phrase: "confirm", weight: 1 },
  { phrase: "as soon as possible", weight: 3 },
];

const negative = ["unhappy", "disappointed", "frustrated", "refund", "failed", "problem", "issue", "wrong", "delay", "cancel"];
const positive = ["thanks", "thank you", "excited", "pleased", "great", "looking forward", "appreciate", "happy"];

function score(text: string, list: Signal[]) {
  return list.reduce((total, item) => total + (text.includes(item.phrase) ? item.weight : 0), 0);
}

function count(text: string, list: string[]) {
  return list.reduce((total, item) => total + (text.includes(item) ? 1 : 0), 0);
}

export function classifyContent(input: {
  sender?: string;
  subject?: string;
  body: string;
}): Classification {
  const text = `${input.subject || ""} ${input.body}`.toLowerCase();
  const ranked = (Object.keys(signals) as EmailCategory[])
    .map((category) => ({ category, score: score(text, signals[category]) }))
    .sort((a, b) => b.score - a.score);
  const winner = ranked[0];
  const runnerUp = ranked[1];
  const category: EmailCategory = winner.score > 0 ? winner.category : "random";

  const negativeScore = count(text, negative);
  const positiveScore = count(text, positive);
  const sentiment: EmailSentiment =
    negativeScore > positiveScore ? "negative" : positiveScore > negativeScore ? "positive" : "neutral";

  const urgency = score(text, urgentSignals);
  let priority: EmailPriority = category === "random" ? "low" : "medium";
  if (urgency >= 6 || (category === "complaint" && urgency >= 4)) priority = "critical";
  else if (urgency >= 2 || (category === "complaint" && winner.score >= 5)) priority = "high";

  const separation = Math.max(0, winner.score - runnerUp.score);
  const confidence = winner.score === 0
    ? 0.58
    : Math.min(0.98, 0.58 + winner.score * 0.035 + separation * 0.018);

  const reasonMap: Record<EmailCategory, string> = {
    complaint: `Detected ${winner.score} weighted issue, failure, refund, or dissatisfaction signals.`,
    booking: `Detected ${winner.score} weighted scheduling, confirmation, or reservation signals.`,
    inquiry: `Detected ${winner.score} weighted information, pricing, or service-question signals.`,
    random: winner.score > 0
      ? `Detected ${winner.score} weighted newsletter or non-operational signals.`
      : "No strong inquiry, complaint, or booking intent was detected.",
  };
  const actionMap: Record<EmailCategory, string> = {
    complaint: priority === "critical"
      ? "Escalate to the responsible owner now, acknowledge the issue, and set a resolution deadline."
      : "Assign to support, acknowledge the issue, and investigate the requested resolution.",
    booking: priority === "high" || priority === "critical"
      ? "Confirm the requested time today and send a calendar invitation."
      : "Check availability, propose matching slots, and send a calendar hold.",
    inquiry: priority === "high" || priority === "critical"
      ? "Route to the relevant owner and answer the request before the stated deadline."
      : "Assign to sales or support and send the requested information.",
    random: "Route to a low-priority reading queue or archive after review.",
  };
  const replyMap: Record<EmailCategory, string> = {
    complaint: "Thank you for flagging this. I’m sorry for the disruption. We’re reviewing it now and will return with a clear resolution and timeline shortly.",
    booking: "Thanks for your message. I’ll check the requested time and send a calendar confirmation or the closest available options shortly.",
    inquiry: "Thanks for reaching out. I’ll share the requested details and the most relevant next steps shortly.",
    random: "Thanks for the update. We’ve received your message and will review it if any action is required.",
  };

  return {
    category,
    confidence: Number(Math.max(0.55, confidence).toFixed(2)),
    priority,
    sentiment,
    reason: reasonMap[category],
    suggested_action: actionMap[category],
    suggested_reply: replyMap[category],
  };
}

export function classifyEmail(
  input: { sender?: string; subject?: string; body: string; timestamp?: string },
  id = `email-${Date.now()}`,
  runId = "SESSION",
): ClassifiedEmail {
  const sender = input.sender?.trim() || "unknown.sender@example.com";
  const subject = input.subject?.trim() || "No subject";
  const body = input.body.trim();
  const result = classifyContent({ sender, subject, body });
  const impact: Record<EmailCategory, string> = {
    inquiry: "A timely answer can convert active interest into a qualified opportunity.",
    complaint: "Fast issue detection reduces escalation risk, SLA exposure, and customer churn.",
    booking: "Immediate routing protects high-intent meetings, interviews, and service bookings.",
    random: "Separating low-signal traffic keeps human attention on operational work.",
  };

  return {
    id,
    sender,
    subject,
    body,
    preview: body.length > 150 ? `${body.slice(0, 147)}…` : body,
    timestamp: input.timestamp || new Date().toISOString(),
    run_id: runId,
    why_it_matters: impact[result.category],
    ...result,
  };
}
