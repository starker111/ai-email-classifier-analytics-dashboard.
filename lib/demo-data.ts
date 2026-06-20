import { classifyEmail } from "@/lib/classifier";
import { ClassifiedEmail, DemoRun } from "@/lib/types";

type Template = {
  sender: string[];
  subject: string[];
  body: string[];
};

const companies = ["Northstar", "Lumen", "Harbor", "Meridian", "Oak & Stone", "Brightpath", "Atlas", "SignalWorks", "Fieldnote", "Coastline"];
const names = ["Maya", "David", "Sophia", "Omar", "Priya", "James", "Nina", "Marcus", "Alicia", "Grace", "Ethan", "Lena"];

const templates: Template[] = [
  {
    sender: ["{name} <{first}@{domain}.com>"],
    subject: ["Urgent: duplicate payment still not refunded", "Escalation — service failed before our deadline", "Cancellation request after repeated support issue"],
    body: [
      "Hi team, our payment failed and we were then charged twice. We need the refund confirmed today because finance closes this afternoon. Please escalate immediately.",
      "The service is still not working after two support replies. This has delayed our customer launch and we need an urgent resolution today.",
      "I’m disappointed that the issue remains unresolved. Please cancel the plan, confirm the refund, and tell me when the payment will be returned.",
    ],
  },
  {
    sender: ["{name} <{first}@{domain}.co>"],
    subject: ["Book a consultation for next week", "Confirming our implementation meeting", "Can we reschedule the product call?"],
    body: [
      "Could we book a 45-minute consultation next Tuesday afternoon? Please share the available time slots and send a calendar invite.",
      "Thursday at 11 AM works for our implementation meeting. Please confirm and include the operations lead on the calendar invitation.",
      "Can we reschedule tomorrow’s call to Friday morning? We are available between 9 and 11 and would appreciate a confirmed slot today.",
    ],
  },
  {
    sender: ["{name} <{first}@{domain}.io>"],
    subject: ["Pricing and feature details for our team", "Question about service availability", "Request for an implementation quotation"],
    body: [
      "We are evaluating the service for a 30-person team. Can you share pricing, plan features, security details, and the onboarding process?",
      "Is the service available in multiple regions, and how does the integration process work with an existing support inbox?",
      "Please send a quotation for the business plan and information about implementation requirements, support, and expected timelines.",
    ],
  },
  {
    sender: ["Editorial Desk <digest@{domain}.news>", "Events Team <updates@{domain}.org>"],
    subject: ["Weekly AI operations digest", "Subscriber offer: June workflow report", "Product community announcement"],
    body: [
      "Your weekly newsletter includes product launches, workflow research, and industry announcements. Manage your subscription or unsubscribe below.",
      "This month’s promotional offer and editorial digest are now available. No action is required unless you want to update your subscription.",
      "A community update featuring upcoming events, popular discussions, and this week’s reading list.",
    ],
  },
  {
    sender: ["Talent Team <talent@{domain}.com>", "{name} <{first}@{domain}.jobs>"],
    subject: ["Interview update — please confirm today", "Schedule the final interview", "Job application status question"],
    body: [
      "We would like to move you to the next interview stage. Please confirm today whether the proposed Wednesday time works for you.",
      "Can we schedule the final interview for Thursday? Please send your available time slots and we will confirm the calendar invitation.",
      "Could you share an update on the application process and the expected timeline for the next interview stage?",
    ],
  },
  {
    sender: ["Billing Desk <billing@{domain}.com>", "{name} <{first}@{domain}.net>"],
    subject: ["Payment failed for account renewal", "Invoice error needs review", "Refund request for cancelled service"],
    body: [
      "Our renewal payment failed this morning and access is now blocked. This is urgent; please restore service and tell us how to retry payment.",
      "The latest invoice contains the wrong quantity and total. Please correct the error before today’s payment deadline.",
      "We cancelled before renewal but were still charged. Please review the account and issue the refund as soon as possible.",
    ],
  },
  {
    sender: ["Client Success <success@{domain}.com>", "{name} <{first}@{domain}.dev>"],
    subject: ["Following up on the proposal", "Client handoff confirmation", "Service availability for July"],
    body: [
      "I’m following up on the proposal and pricing details. Can you confirm the next step and whether implementation can begin in July?",
      "Thanks for the productive meeting. Please confirm the handoff process and who will own the next implementation action.",
      "Is your consultation service available in July? We would like details about the process, timeline, and possible meeting slots.",
    ],
  },
];

function hash(seed: number) {
  let value = seed || 1;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

function pick<T>(values: T[], random: () => number) {
  return values[Math.floor(random() * values.length)];
}

function fill(value: string, random: () => number) {
  const name = pick(names, random);
  const company = pick(companies, random);
  const first = name.toLowerCase();
  const domain = company.toLowerCase().replace(/[^a-z]/g, "");
  return value.replaceAll("{name}", name).replaceAll("{first}", first).replaceAll("{domain}", domain);
}

export function generateDemoRun(runNumber = 1, size = 25): DemoRun {
  const createdAt = new Date();
  const seed = createdAt.getTime() + runNumber * 7919;
  const random = hash(seed);
  const runId = `DEMO-${createdAt.toISOString().slice(0, 10).replaceAll("-", "")}-${String(runNumber).padStart(3, "0")}-${Math.floor(random() * 9000 + 1000)}`;
  const emails: ClassifiedEmail[] = Array.from({ length: Math.max(25, size) }, (_, index) => {
    const template = templates[(index + Math.floor(random() * templates.length)) % templates.length];
    const sender = fill(pick(template.sender, random), random);
    const subject = fill(pick(template.subject, random), random);
    const body = fill(pick(template.body, random), random);
    const minutesAgo = Math.floor(random() * 10080) + index * 7;
    return classifyEmail(
      {
        sender,
        subject,
        body,
        timestamp: new Date(createdAt.getTime() - minutesAgo * 60_000).toISOString(),
      },
      `${runId}-${String(index + 1).padStart(3, "0")}`,
      runId,
    );
  }).sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

  return { runId, runNumber, createdAt: createdAt.toISOString(), emails };
}

export const demoEmails = generateDemoRun(1).emails;
