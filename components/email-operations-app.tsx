"use client";

import {
  AlertTriangle, ArrowRight, BarChart3, Check, ChevronRight,
  Database, Download, FileSpreadsheet, Github, Inbox, Mail,
  Menu, Play, RefreshCcw, Search, ServerCog, ShieldCheck, Upload, X,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { buildSummary } from "@/lib/analytics";
import { classifyEmail } from "@/lib/classifier";
import { classifiedToCsv, parseEmailCsv } from "@/lib/csv";
import { generateDemoRun } from "@/lib/demo-data";
import {
  BackendStatus as BackendStatusType, ClassifiedEmail, DemoRun,
  EmailCategory, EmailPriority,
} from "@/lib/types";

const STORAGE_KEY = "ai-email-classifier-demo-runs-v2";
const pipeline = [
  "Email received", "Text extracted", "AI classification started",
  "JSON parsed", "Category assigned", "Suggested action generated", "Analytics updated",
];
const categories: EmailCategory[] = ["inquiry", "complaint", "booking", "random"];
const priorityOrder: EmailPriority[] = ["critical", "high", "medium", "low"];
const chartInk = ["#111111", "#525252", "#9A9A94", "#D1D1CB"];

const testEmails = [
  ["Customer Complaint", "customer@acme.co", "Urgent refund for failed delivery", "Our order arrived late and damaged. We need a refund today because this issue is blocking our customer launch. Please escalate immediately."],
  ["Booking Request", "founder@northstar.io", "Book a product consultation", "Can we schedule a 45-minute consultation next Tuesday afternoon? Please share available slots and send a calendar invite."],
  ["Job Interview", "talent@lumen.com", "Final interview — confirm today", "We would like to schedule your final interview for Thursday at 2 PM. Please confirm today whether this time works."],
  ["Pricing Inquiry", "ops@meridian.co", "Pricing for a 40-person team", "Can you share pricing, plan features, implementation details, and support availability for a 40-person operations team?"],
  ["Random Newsletter", "digest@workflow.news", "This week in AI operations", "Your weekly newsletter of product announcements, promotions, research, and community updates. Unsubscribe below."],
  ["Payment Issue", "finance@atlas.net", "Payment failed before renewal deadline", "Our payment failed and access is blocked. This is urgent because the renewal deadline is today. Please help immediately."],
  ["Refund Request", "buyer@harbor.co", "Refund request after cancellation", "We cancelled the service before renewal but were charged again. Please review the error and issue a refund as soon as possible."],
  ["Client Follow-up", "client@signalworks.dev", "Following up on proposal", "I’m following up on the proposal and quotation. Can you confirm the next step and whether implementation is available in July?"],
] as const;

function title(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function fmtDate(value: string, full = false) {
  return new Intl.DateTimeFormat("en-US", full
    ? { dateStyle: "medium", timeStyle: "short" }
    : { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" }
  ).format(new Date(value));
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

function Label({ children, red = false }: { children: React.ReactNode; red?: boolean }) {
  return <span className={`label ${red ? "label-red" : ""}`}>{children}</span>;
}

function SectionHead({ kicker, title: heading, copy, invert = false }: {
  kicker: string; title: string; copy?: string; invert?: boolean;
}) {
  return (
    <div className={`section-head ${invert ? "section-head-invert" : ""}`}>
      <div className="kicker">{kicker}</div>
      <h2>{heading}</h2>
      {copy && <p>{copy}</p>}
    </div>
  );
}

function BackendStatusCard({ status, loading, onCheck }: {
  status: BackendStatusType | null; loading: boolean; onCheck: () => void;
}) {
  const message = !status
    ? "Reading server configuration…"
    : status.mode === "live"
      ? "Live n8n analytics and classification are connected."
      : status.backendReachable
        ? "Live n8n analytics connected. Classification can still use the safe fallback."
        : status.analyticsWebhookConfigured || status.classifyWebhookConfigured
          ? "Webhook configured but not reachable. Check n8n hosting or environment variables."
          : "Demo Mode Active — use paste email or CSV. Real Gmail connects privately through n8n.";
  return (
    <article className="status-card">
      <div className="status-card-top">
        <Label red={status?.mode === "live"}>{status?.mode || "checking"} mode</Label>
        <button className="text-button" onClick={onCheck} disabled={loading}>
          <RefreshCcw size={13} className={loading ? "spin" : ""} /> Check connection
        </button>
      </div>
      <h3>{message}</h3>
      <div className="status-grid">
        {[
          ["Analytics webhook", status?.analyticsWebhookConfigured],
          ["Classify webhook", status?.classifyWebhookConfigured],
          ["Server secret", status?.secretConfigured],
          ["Backend reachable", status?.backendReachable],
        ].map(([name, active]) => (
          <span key={String(name)}><i className={active ? "on" : ""} />{name}</span>
        ))}
      </div>
    </article>
  );
}

function DetailPanel({ email, onClose }: { email: ClassifiedEmail; onClose: () => void }) {
  return (
    <div className="detail-backdrop" onMouseDown={onClose}>
      <article className="detail-panel" onMouseDown={(event) => event.stopPropagation()}>
        <header>
          <div>
            <div className="kicker">Classification dispatch / {email.run_id}</div>
            <h2>{email.subject}</h2>
            <p>{email.sender} · {fmtDate(email.timestamp, true)}</p>
          </div>
          <button className="square-button" onClick={onClose} aria-label="Close email detail"><X /></button>
        </header>
        <div className="detail-badges">
          <Label>{email.category}</Label><Label red={email.priority === "critical" || email.priority === "high"}>{email.priority} priority</Label>
          <Label>{email.sentiment}</Label><Label>{Math.round(email.confidence * 100)}% confidence</Label>
        </div>
        <section className="message-copy"><div className="kicker">Original message</div><p>{email.body}</p></section>
        <div className="detail-columns">
          <section><div className="kicker">AI reasoning</div><p>{email.reason}</p></section>
          <section><div className="kicker">Suggested action</div><p>{email.suggested_action}</p></section>
          <section><div className="kicker">Suggested reply</div><p>{email.suggested_reply}</p></section>
          <section><div className="kicker">Why this matters</div><p>{email.why_it_matters}</p></section>
        </div>
      </article>
    </div>
  );
}

export function EmailOperationsApp() {
  const configuredGithubUrl = process.env.NEXT_PUBLIC_GITHUB_URL?.trim();
  const githubUrl =
    configuredGithubUrl?.startsWith("https://") ||
    configuredGithubUrl?.startsWith("http://")
      ? configuredGithubUrl
      : "https://github.com/starker111";
  const [emails, setEmails] = useState<ClassifiedEmail[]>([]);
  const [runs, setRuns] = useState<DemoRun[]>([]);
  const [activeRun, setActiveRun] = useState<DemoRun | null>(null);
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(-1);
  const [selected, setSelected] = useState<ClassifiedEmail | null>(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [menu, setMenu] = useState(false);
  const [status, setStatus] = useState<BackendStatusType | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [form, setForm] = useState({ sender: "finance@acme.co", subject: "Urgent duplicate payment", body: "We were charged twice and need a refund today before our finance deadline. Please escalate this issue immediately." });
  const [result, setResult] = useState<ClassifiedEmail | null>(null);
  const [classifying, setClassifying] = useState(false);
  const [csvProgress, setCsvProgress] = useState(0);
  const [notice, setNotice] = useState("");
  const csvRef = useRef<HTMLInputElement>(null);
  const summary = useMemo(() => buildSummary(emails), [emails]);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]") as DemoRun[];
      setRuns(stored);
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
    void checkStatus();
  }, []);

  async function checkStatus() {
    setStatusLoading(true);
    try {
      const response = await fetch("/api/status", { cache: "no-store" });
      setStatus(await response.json() as BackendStatusType);
    } catch {
      setStatus({ demoMode: true, analyticsWebhookConfigured: false, classifyWebhookConfigured: false, secretConfigured: false, backendReachable: false, mode: "demo" });
    } finally {
      setStatusLoading(false);
    }
  }

  function storeRuns(next: DemoRun[]) {
    const limited = next.slice(0, 5);
    setRuns(limited);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(limited));
  }

  async function runDemo() {
    if (running) return;
    setRunning(true);
    setNotice("");
    setStep(0);
    const runNumber = (runs[0]?.runNumber || 0) + 1;
    for (let index = 0; index < pipeline.length; index += 1) {
      setStep(index);
      await new Promise((resolve) => window.setTimeout(resolve, 270));
    }
    let run: DemoRun;
    try {
      const response = await fetch("/api/demo/classify", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ runNumber }),
      });
      const payload = await response.json() as { run: DemoRun };
      run = payload.run;
    } catch {
      run = generateDemoRun(runNumber);
    }
    setActiveRun(run);
    setEmails(run.emails);
    storeRuns([run, ...runs]);
    setStep(pipeline.length);
    setRunning(false);
    setNotice(`${run.runId} processed ${run.emails.length} new messages.`);
    const urgent = run.emails.find((email) => email.priority === "critical") || run.emails.find((email) => email.priority === "high");
    if (urgent) window.setTimeout(() => setSelected(urgent), 450);
    window.setTimeout(() => document.querySelector("#dashboard")?.scrollIntoView({ behavior: "smooth" }), 250);
  }

  async function classifyPaste() {
    if (!form.body.trim()) return;
    setClassifying(true);
    setNotice("");
    try {
      const response = await fetch("/api/classify", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      const payload = await response.json() as { success: boolean; email?: ClassifiedEmail; source?: string };
      if (!payload.success || !payload.email) throw new Error();
      const email = { ...payload.email, run_id: payload.email.run_id || "PASTE-SESSION" };
      setResult(email);
      setEmails((current) => [email, ...current]);
      setNotice(`Classified through ${payload.source === "n8n" ? "the private n8n webhook" : "the local demo engine"}.`);
    } catch {
      const email = classifyEmail(form, undefined, "PASTE-SESSION");
      setResult(email);
      setEmails((current) => [email, ...current]);
      setNotice("Private backend unavailable; local classifier fallback used.");
    } finally {
      setClassifying(false);
    }
  }

  async function importCsv(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setCsvProgress(5);
    try {
      const rows = parseEmailCsv(await file.text()).slice(0, 250);
      const runId = `CSV-${Date.now()}`;
      const batch: ClassifiedEmail[] = [];
      for (let index = 0; index < rows.length; index += 1) {
        batch.push(classifyEmail(rows[index], `${runId}-${index + 1}`, runId));
        setCsvProgress(Math.round(((index + 1) / rows.length) * 100));
        if (index % 12 === 0) await new Promise((resolve) => window.setTimeout(resolve, 0));
      }
      setEmails(batch);
      setActiveRun(null);
      setNotice(`${batch.length} CSV messages classified. Results are ready to export.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to parse this CSV.");
    } finally {
      window.setTimeout(() => setCsvProgress(0), 1000);
      event.target.value = "";
    }
  }

  const visible = useMemo(() => emails.filter((email) => {
    const categoryMatch = filter === "all" || email.category === filter;
    const queryMatch = `${email.sender} ${email.subject} ${email.body}`.toLowerCase().includes(search.toLowerCase());
    return categoryMatch && queryMatch;
  }), [emails, filter, search]);

  const categoryData = categories.map((category) => ({ name: title(category), value: emails.filter((email) => email.category === category).length }));
  const priorityData = priorityOrder.map((priority) => ({ name: title(priority), value: emails.filter((email) => email.priority === priority).length }));
  const sentimentData = ["negative", "neutral", "positive"].map((sentiment) => ({ name: title(sentiment), value: emails.filter((email) => email.sentiment === sentiment).length }));
  const timelineData = useMemo(() => {
    const map = new Map<string, number>();
    [...emails].reverse().forEach((email) => {
      const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(email.timestamp));
      map.set(date, (map.get(date) || 0) + 1);
    });
    return Array.from(map, ([date, volume]) => ({ date, volume }));
  }, [emails]);
  const senderData = useMemo(() => {
    const map = new Map<string, number>();
    emails.forEach((email) => {
      const match = email.sender.match(/@([a-z0-9-]+)/i);
      const sender = match?.[1] || email.sender.split(" ")[0];
      map.set(sender, (map.get(sender) || 0) + 1);
    });
    return Array.from(map, ([sender, count]) => ({ sender, count })).sort((a, b) => b.count - a.count).slice(0, 5);
  }, [emails]);

  const editionDate = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" }).format(new Date());
  const activeRunNumber = activeRun?.runNumber || runs[0]?.runNumber || 0;

  return (
    <main id="top">
      <header className="masthead">
        <div className="mast-meta">
          <span>Vol. 1</span><span>AI Operations Edition</span><span>{editionDate}</span>
        </div>
        <div className="mast-title">
          <a href="#top">AI Email Classifier</a>
          <button className="menu-button" onClick={() => setMenu(!menu)} aria-label="Toggle menu"><Menu /></button>
        </div>
        <nav className={menu ? "open" : ""}>
          {[
            ["Demo", "#demo"], ["Use Your Email", "#use-email"], ["Dashboard", "#dashboard"],
            ["Workflow", "#workflow"], ["Architecture", "#architecture"],
          ].map(([name, href]) => <a key={name} href={href} onClick={() => setMenu(false)}>{name}</a>)}
          <a href={githubUrl} target="_blank" rel="noopener noreferrer">GitHub</a>
        </nav>
      </header>

      <section className="ticker" aria-label="Product capability ticker">
        <div>
          {["LIVE DEMO MODE", "EMAILS CLASSIFIED", "COMPLAINTS ROUTED", "BOOKINGS DETECTED", "ACTION QUEUE GENERATED", "GMAIL WORKFLOW VIA N8N", "ANALYTICS WEBHOOK READY"].map((item) => (
            <span key={item}><i>●</i>{item}</span>
          ))}
        </div>
      </section>

      <section className="hero">
        <div className="hero-copy">
          <div className="kicker">AI Email Operations / Public Intelligence Report</div>
          <h1>AI Email Classifier <em>&amp;</em> Analytics Dashboard</h1>
          <p>An AI email operations system that classifies inbox messages, detects priority, recommends actions, and converts unstructured emails into business analytics.</p>
          <div className="button-row">
            <button className="button primary" onClick={runDemo} disabled={running}><Play size={16} /> Run Recruiter Demo</button>
            <a className="button secondary" href="#use-email">Try With Your Email</a>
            <a className="button secondary" href="#architecture">View Architecture</a>
            <a
              className="button secondary"
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Github size={16} /> GitHub
            </a>
          </div>
        </div>
        <aside className="hero-ledger">
          <div className="ledger-head"><span>System Ledger</span><Label red>{status?.mode || "demo"}</Label></div>
          {[
            ["Mode", title(status?.mode || "demo")],
            ["n8n workflow", "Available"],
            ["Gmail automation", "Private workflow"],
            ["Dashboard", "Public demo ready"],
            ["Categories", "Inquiry / Complaint / Booking / Random"],
          ].map(([name, value]) => <div className="ledger-row" key={name}><span>{name}</span><strong>{value}</strong></div>)}
          <div className="ledger-note">No Gmail account, OAuth token, Sheet ID, or n8n credential is exposed by this public interface.</div>
        </aside>
      </section>

      <section className="problem editorial-section">
        <div className="problem-lead">
          <SectionHead kicker="The operational problem" title="Inbox chaos is expensive, invisible work." />
          <p className="dropcap">Teams lose time sorting inboxes manually while important complaints, bookings, pricing requests, and interview updates compete with newsletters. This system turns that unstructured stream into structured operations data and an immediate action queue.</p>
        </div>
        <div className="problem-list">
          {[
            ["01", "Manual sorting", "Reading and forwarding every message delays the real work."],
            ["02", "Buried urgency", "Refunds, failures, and deadlines can disappear in ordinary inbox traffic."],
            ["03", "No analytics", "Unstructured email rarely becomes measurable demand or workload data."],
            ["04", "Slow routing", "Complaints and bookings need faster owners, not another shared queue."],
          ].map(([num, heading, copy]) => <article key={num}><b>{num}</b><h3>{heading}</h3><p>{copy}</p></article>)}
        </div>
      </section>

      <section className="demo-section" id="demo">
        <div className="demo-intro">
          <SectionHead invert kicker="90-second recruiter demonstration" title="One click. A fresh inbox. A visible decision trail." copy="Every run generates a new batch, a unique run ID, a mechanical execution timeline, updated analytics, and a highlighted high-priority email." />
          <button className="button light" onClick={runDemo} disabled={running}>{running ? <RefreshCcw className="spin" size={16} /> : <Play size={16} />}{running ? "Processing new inbox…" : "Run Recruiter Demo"}</button>
          <div className="run-meta">
            <span>DEMO RUN #{String(activeRunNumber + (running ? 1 : 0)).padStart(3, "0")}</span>
            <span>{activeRun?.runId || "AWAITING EXECUTION"}</span>
          </div>
        </div>
        <div className="timeline">
          <div className="timeline-head"><span>Execution timeline</span><span>{running ? "RUNNING" : step >= pipeline.length ? "COMPLETE" : "STANDBY"}</span></div>
          {pipeline.map((name, index) => {
            const complete = step > index || step >= pipeline.length;
            const active = step === index && running;
            return <div className={`timeline-row ${complete ? "complete" : ""} ${active ? "active" : ""}`} key={name}>
              <span>{String(index + 1).padStart(2, "0")}</span><strong>{name}</strong><i>{complete ? "DONE" : active ? "PROCESSING" : "WAITING"}</i>
            </div>;
          })}
        </div>
      </section>

      <section className="dashboard-section" id="dashboard">
        <div className="dashboard-title">
          <SectionHead kicker="Operations command center" title="Inbox Intelligence Dashboard" copy="Session data combines fresh demo runs, pasted messages, CSV imports, or private n8n analytics when configured." />
          <div className="dashboard-utilities">
            <button className="button secondary" onClick={runDemo}><RefreshCcw size={15} /> New run</button>
            <button className="button secondary" disabled={!emails.length} onClick={() => download("classified-emails.csv", classifiedToCsv(emails as unknown as Record<string, unknown>[]))}><Download size={15} /> Export CSV</button>
          </div>
        </div>
        {notice && <div className="notice"><span>Dispatch</span>{notice}</div>}
        {!emails.length ? (
          <div className="empty-state">
            <Inbox size={36} /><h3>No dispatches on record.</h3><p>Run the recruiter demo, classify a pasted email, or upload a CSV to populate this edition.</p>
            <button className="button primary" onClick={runDemo}>Generate fresh inbox</button>
          </div>
        ) : (
          <>
            <div className="metrics-grid">
              {[
                ["Total processed", summary.total, "Messages in current session"],
                ["Inquiry", summary.inquiry, "Sales and information intent"],
                ["Complaint", summary.complaint, "Issue and refund signals"],
                ["Booking", summary.booking, "Meetings and appointments"],
                ["Random", summary.random, "Low-signal traffic"],
                ["High priority", summary.highPriority, "High + critical action queue"],
                ["Avg. confidence", `${Math.round(summary.averageConfidence * 100)}%`, "Weighted rule confidence"],
                ["Time saved", `${summary.timeSavedHours}h`, "At 2.5 min manual triage"],
                ["Last run ID", activeRun?.runId.split("-").slice(-2).join("-") || emails[0]?.run_id, "Full ID stored per record"],
                ["Backend mode", title(status?.mode || "demo"), "Status-aware server routing"],
              ].map(([label, value, detail]) => <article className="metric" key={String(label)}><span>{label}</span><strong>{value}</strong><p>{detail}</p></article>)}
            </div>
            <div className="charts-grid">
              <article className="chart-card">
                <div className="chart-head"><div><span>Fig. 01</span><h3>Category distribution</h3></div><Label>{summary.total} records</Label></div>
                <div className="chart"><ResponsiveContainer>
                  <PieChart><Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={78} stroke="#F9F9F7" strokeWidth={2}>
                    {categoryData.map((item, index) => <Cell key={item.name} fill={chartInk[index]} />)}
                  </Pie><Tooltip /></PieChart>
                </ResponsiveContainer></div>
                <div className="chart-key">{categoryData.map((item, index) => <span key={item.name}><i style={{ background: chartInk[index] }} />{item.name}<b>{item.value}</b></span>)}</div>
              </article>
              <article className="chart-card">
                <div className="chart-head"><div><span>Fig. 02</span><h3>Priority distribution</h3></div><Label red>{summary.highPriority} urgent</Label></div>
                <div className="chart"><ResponsiveContainer>
                  <BarChart data={priorityData}><CartesianGrid stroke="#E5E5E0" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="value" fill="#111111">{priorityData.map((item) => <Cell key={item.name} fill={item.name === "Critical" ? "#CC0000" : "#111111"} />)}</Bar></BarChart>
                </ResponsiveContainer></div>
              </article>
              <article className="chart-card">
                <div className="chart-head"><div><span>Fig. 03</span><h3>Sentiment</h3></div></div>
                <div className="chart"><ResponsiveContainer>
                  <BarChart data={sentimentData} layout="vertical"><CartesianGrid stroke="#E5E5E0" horizontal={false} /><XAxis type="number" hide /><YAxis dataKey="name" type="category" width={70} tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="value" fill="#525252" /></BarChart>
                </ResponsiveContainer></div>
              </article>
              <article className="chart-card">
                <div className="chart-head"><div><span>Fig. 04</span><h3>Emails over time</h3></div></div>
                <div className="chart"><ResponsiveContainer>
                  <AreaChart data={timelineData}><CartesianGrid stroke="#E5E5E0" vertical={false} /><XAxis dataKey="date" tick={{ fontSize: 9 }} /><YAxis allowDecimals={false} tick={{ fontSize: 9 }} /><Tooltip /><Area dataKey="volume" stroke="#CC0000" fill="#CC0000" fillOpacity={0.08} /></AreaChart>
                </ResponsiveContainer></div>
              </article>
              <article className="chart-card">
                <div className="chart-head"><div><span>Fig. 05</span><h3>Top sender domains</h3></div></div>
                <div className="chart"><ResponsiveContainer>
                  <BarChart data={senderData} layout="vertical"><XAxis type="number" hide /><YAxis dataKey="sender" type="category" width={85} tick={{ fontSize: 9 }} /><Tooltip /><Bar dataKey="count" fill="#111111" /></BarChart>
                </ResponsiveContainer></div>
              </article>
              <article className="chart-card action-card">
                <div className="chart-head"><div><span>Queue A</span><h3>Action queue</h3></div></div>
                <div className="action-list">
                  {emails.filter((email) => email.priority === "critical" || email.priority === "high").slice(0, 5).map((email) => (
                    <button key={email.id} onClick={() => setSelected(email)}><i /><span><strong>{email.subject}</strong><small>{email.suggested_action}</small></span><ChevronRight /></button>
                  ))}
                </div>
              </article>
            </div>
            <article className="email-table-card">
              <div className="table-tools">
                <div><span>Ledger 01</span><h3>Email classification results</h3></div>
                <div className="table-controls">
                  <label><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search dispatches" /></label>
                  <select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}</select>
                </div>
              </div>
              <div className="table-scroll">
                <table>
                  <thead><tr><th>Time</th><th>Sender / Subject</th><th>Category</th><th>Priority</th><th>Sentiment</th><th>Confidence</th><th>Action</th></tr></thead>
                  <tbody>{visible.map((email) => (
                    <tr key={email.id} onClick={() => setSelected(email)}>
                      <td>{fmtDate(email.timestamp)}</td>
                      <td><strong>{email.subject}</strong><small>{email.sender}</small></td>
                      <td><Label>{email.category}</Label></td>
                      <td><span className={`priority priority-${email.priority}`}>{email.priority}</span></td>
                      <td>{email.sentiment}</td><td>{Math.round(email.confidence * 100)}%</td><td>{email.suggested_action}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </article>
          </>
        )}
      </section>

      <section className="use-email editorial-section" id="use-email">
        <SectionHead kicker="Safe public testing desk" title="Use Your Own Email" copy="Paste text or upload a local CSV. The browser never asks for Gmail access; private Gmail automation remains inside your n8n instance." />
        <div className="input-grid">
          <article className="paste-card">
            <div className="option-head"><b>Option A</b><h3>Paste Email</h3><span>Instant classification</span></div>
            <label>Sender<input value={form.sender} onChange={(event) => setForm({ ...form, sender: event.target.value })} /></label>
            <label>Subject<input value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} /></label>
            <label>Email body<textarea value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} /></label>
            <button className="button primary" onClick={classifyPaste} disabled={classifying}>{classifying ? "Classifying…" : "Classify Email"}</button>
          </article>
          <article className="result-card">
            <div className="option-head"><b>AI Result</b><h3>{result ? result.subject : "Awaiting copy"}</h3><span>{result ? `${Math.round(result.confidence * 100)}% confidence` : "No result yet"}</span></div>
            {result ? <>
              <div className="result-flags"><Label>{result.category}</Label><Label red={result.priority === "critical" || result.priority === "high"}>{result.priority}</Label><Label>{result.sentiment}</Label></div>
              {[["Reason", result.reason], ["Suggested action", result.suggested_action], ["Suggested reply", result.suggested_reply]].map(([name, value]) => <section key={name}><span>{name}</span><p>{value}</p></section>)}
            </> : <div className="result-empty"><Mail /><p>Classification JSON will be translated into an operational recommendation here.</p></div>}
          </article>
          <article className="csv-card">
            <div className="option-head"><b>Option B</b><h3>Upload Email CSV</h3><span>sender, subject, body, timestamp</span></div>
            <FileSpreadsheet size={40} />
            <p>Classify up to 250 rows locally, update the dashboard, then export enriched results.</p>
            <input ref={csvRef} type="file" accept=".csv,text/csv" onChange={importCsv} hidden />
            <button className="button secondary" onClick={() => csvRef.current?.click()}><Upload size={15} /> Choose CSV</button>
            {csvProgress > 0 && <div className="progress"><i style={{ width: `${csvProgress}%` }} /></div>}
            <button className="text-button" disabled={!emails.length} onClick={() => download("classified-email-results.csv", classifiedToCsv(emails as unknown as Record<string, unknown>[]))}><Download size={13} /> Export current results</button>
          </article>
        </div>
        <div className="quick-tests">
          <div><span>Test desk</span><h3>Business email specimens</h3></div>
          <div>{testEmails.map(([name, sender, subject, body]) => <button key={name} onClick={() => { setForm({ sender, subject, body }); document.querySelector(".paste-card")?.scrollIntoView({ behavior: "smooth", block: "center" }); }}>{name}</button>)}</div>
        </div>
      </section>

      <section className="connection-section">
        <div>
          <SectionHead kicker="Option C / Private integration" title="Connect Gmail Workflow" copy="This is not a public OAuth button. Gmail credentials remain in n8n, and the Next.js server receives only webhook analytics or classification responses." />
          <ol>{["Import the n8n workflow", "Connect Gmail credentials in n8n", "Connect Google Sheets credentials", "Activate the workflow", "Add webhook URLs as environment variables", "The dashboard begins reading analytics"].map((item) => <li key={item}>{item}</li>)}</ol>
        </div>
        <BackendStatusCard status={status} loading={statusLoading} onCheck={checkStatus} />
      </section>

      <section className="workflow-section" id="workflow">
        <SectionHead invert kicker="Source-of-truth workflow" title="Real Workflow Behind This Demo" copy="The public dashboard runs safely without Gmail access. The real backend processes actual unread Gmail messages when connected privately in n8n." />
        <div className="workflow-flow">
          {["Gmail Inbox", "n8n Gmail Trigger", "Email Extractor", "Ollama LLM", "JSON Parser", "Category Router", "Gmail Labels", "Google Sheets", "Analytics Webhook", "Next.js Dashboard"].map((item, index) => (
            <div key={item}><span>{String(index + 1).padStart(2, "0")}</span><strong>{item}</strong>{index < 9 && <ArrowRight />}</div>
          ))}
        </div>
        <div className="workflow-facts">
          <article><b>Every 5 min</b><p>Unread inbox polling through the Gmail Trigger.</p></article>
          <article><b>4 categories</b><p>Inquiry, complaint, booking, and random.</p></article>
          <article><b>Structured JSON</b><p>Category, confidence, reason, and suggested action.</p></article>
          <article><b>email-analytics</b><p>Sheets-backed analytics webhook path.</p></article>
        </div>
      </section>

      <section className="architecture-section editorial-section" id="architecture">
        <SectionHead kicker="System architecture" title="Two flows. One classification contract." copy="The same category schema makes the public proof and private Gmail workflow easy to compare without pretending private credentials are connected." />
        <div className="architecture-grid">
          <article>
            <div className="option-head"><b>Flow A</b><h3>Public Demo Flow</h3><span>Credential-free</span></div>
            {["Sample / pasted / CSV emails", "Local rules classifier", "Analytics engine", "Dashboard UI"].map((node, index) => <div className="arch-node" key={node}><span>{index + 1}</span><strong>{node}</strong></div>)}
          </article>
          <article>
            <div className="option-head"><b>Flow B</b><h3>Private Gmail Workflow</h3><span>n8n-controlled</span></div>
            {["Gmail Inbox", "n8n + Ollama classifier", "Gmail labels", "Google Sheets", "Analytics webhook", "Next.js dashboard"].map((node, index) => <div className="arch-node" key={node}><span>{index + 1}</span><strong>{node}</strong></div>)}
          </article>
        </div>
      </section>

      <section className="why-section">
        <SectionHead kicker="Evidence, not overclaim" title="Why This Works With Real Gmail" />
        <div className="why-grid">
          {[
            ["Safe public inputs", "The app uses demo, pasted, and CSV messages without requesting inbox access."],
            ["Real Gmail intake", "The private n8n workflow already watches unread Gmail and fetches complete messages."],
            ["Shared schema", "Demo and workflow outputs use the same four normalized categories."],
            ["Operational logging", "The n8n workflow labels Gmail and appends classification records to Sheets."],
            ["Webhook analytics", "The dashboard can read real summaries through a server-side n8n webhook."],
            ["Privacy boundary", "Credential IDs, Sheet IDs, OAuth values, and secrets never enter client code."],
          ].map(([heading, copy], index) => <article key={heading}><span>{String(index + 1).padStart(2, "0")}</span><h3>{heading}</h3><p>{copy}</p></article>)}
        </div>
      </section>

      <section className="impact-section">
        <div>
          <SectionHead invert kicker="Business impact" title="From inbox traffic to accountable operations." />
          <ul>{["Reduces manual inbox sorting", "Detects urgent email faster", "Creates structured analytics", "Builds action queues", "Supports service, recruiting, sales, and operations"].map((item) => <li key={item}><Check />{item}</li>)}</ul>
        </div>
        <div className="impact-numbers">
          {[["25+", "fresh demo emails per run"], ["4", "classification categories"], ["90%+", "confidence when signals are clear"], ["5+ hrs", "estimated weekly sorting saved"]].map(([value, label]) => <article key={value}><strong>{value}</strong><span>{label}</span></article>)}
        </div>
      </section>

      <section className="readiness editorial-section">
        <SectionHead kicker="Production readiness ledger" title="Built to demonstrate safely—and connect honestly." />
        <div className="readiness-grid">
          {[
            [Mail, "Gmail workflow exists in n8n"], [Database, "Webhook analytics supported"],
            [ShieldCheck, "Secrets remain server-side"], [Inbox, "Demo mode protects private email"],
            [FileSpreadsheet, "CSV and paste testing"], [BarChart3, "Live and demo dashboards"],
            [AlertTriangle, "Graceful error fallback"], [ServerCog, "OAuth extension path"],
          ].map(([Icon, text]) => {
            const Cmp = Icon as typeof Mail;
            return <article key={String(text)}><Cmp /><span>{text as string}</span></article>;
          })}
        </div>
      </section>

      <section className="history editorial-section">
        <div><SectionHead kicker="Local run archive" title="Recent Demo Runs" /><button className="text-button" onClick={() => { storeRuns([]); setNotice("Demo history cleared."); }}>Clear demo history</button></div>
        <div className="history-table">
          {runs.length ? runs.map((run) => <button key={run.runId} onClick={() => { setActiveRun(run); setEmails(run.emails); document.querySelector("#dashboard")?.scrollIntoView({ behavior: "smooth" }); }}><span>Run #{String(run.runNumber).padStart(3, "0")}</span><strong>{run.runId}</strong><span>{fmtDate(run.createdAt, true)}</span><span>{run.emails.length} emails</span><ChevronRight /></button>) : <p>No local history. Run the demo to print the first edition.</p>}
        </div>
      </section>

      <footer>
        <div><strong>AI Email Classifier</strong><span>AI Operations Edition / Vol. 1</span></div>
        <p>Public demo: no Gmail access. Private backend: n8n + Gmail + Ollama + Google Sheets.</p>
        <a href="#top">Back to masthead ↑</a>
      </footer>
      {selected && <DetailPanel email={selected} onClose={() => setSelected(null)} />}
    </main>
  );
}
