export type EmailCategory = "inquiry" | "complaint" | "booking" | "random";
export type EmailPriority = "critical" | "high" | "medium" | "low";
export type EmailSentiment = "positive" | "neutral" | "negative";
export type BackendMode = "demo" | "hybrid" | "live";

export interface Classification {
  category: EmailCategory;
  confidence: number;
  priority: EmailPriority;
  sentiment: EmailSentiment;
  reason: string;
  suggested_action: string;
  suggested_reply: string;
}

export interface ClassifiedEmail extends Classification {
  id: string;
  sender: string;
  subject: string;
  body: string;
  preview: string;
  timestamp: string;
  run_id: string;
  why_it_matters: string;
}

export interface DemoRun {
  runId: string;
  runNumber: number;
  createdAt: string;
  emails: ClassifiedEmail[];
}

export interface AnalyticsSummary {
  total: number;
  inquiry: number;
  complaint: number;
  booking: number;
  random: number;
  highPriority: number;
  averageConfidence: number;
  timeSavedHours: number;
}

export interface BackendStatus {
  demoMode: boolean;
  analyticsWebhookConfigured: boolean;
  classifyWebhookConfigured: boolean;
  secretConfigured: boolean;
  backendReachable: boolean;
  mode: BackendMode;
}
