# AI Email Classifier & Analytics Dashboard

A recruiter-facing AI email operations product built around a real n8n Gmail workflow. The public application safely demonstrates classification, priority detection, suggested actions, replies, CSV processing, and analytics without requesting Gmail access.

## What it demonstrates

- Fresh 25+ message demo runs with unique IDs, timestamps, senders, subjects, and ordering
- Inquiry, complaint, booking, and random classification
- Confidence, priority, sentiment, reasoning, action, and reply generation
- Mechanical seven-stage execution timeline
- Category, priority, sentiment, volume, sender, and action-queue analytics
- Dense searchable email ledger and full detail panel
- Paste-email classification and business test specimens
- CSV upload, progress, dashboard ingestion, and classified CSV export
- Recent demo runs saved in localStorage
- Demo, hybrid, and live backend status
- Server-side n8n webhook proxying with safe local fallbacks
- Responsive newsprint/editorial design

## Technology

- Next.js App Router, React, and TypeScript
- Recharts
- Custom newsprint design system using Playfair Display, Lora, Inter, and JetBrains Mono
- n8n, Gmail, Ollama, and Google Sheets for the private workflow
- Vercel-compatible server routes

## Public demo vs. private Gmail workflow

The public app does not ask for Gmail authorization and does not expose n8n credentials, OAuth IDs, Google Sheet IDs, or webhook secrets. It uses generated data, pasted email, or local CSV files.

The private workflow polls unread Gmail every five minutes, fetches the full message, prepares the text, classifies with Ollama, parses JSON, routes by category, applies Gmail labels, logs to Google Sheets, marks messages read, and exposes analytics at the `email-analytics` webhook.

## Run locally

Requires Node.js 20+.

```bash
npm install
copy .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Verification:

```bash
npm run typecheck
npm run lint
npm run build
```

## Environment variables

```env
N8N_ANALYTICS_WEBHOOK_URL=
N8N_CLASSIFY_WEBHOOK_URL=
N8N_WEBHOOK_SECRET=
NEXT_PUBLIC_DEMO_MODE=true
NEXT_PUBLIC_GITHUB_URL=https://github.com/starker111/Autonomous-Business-Workflow-Bot
```

Leave the three private n8n values blank for a fully working public demo. Never create a `NEXT_PUBLIC_N8N_WEBHOOK_SECRET`.

## API routes

- `POST /api/demo/classify`: creates a new generated demo run.
- `POST /api/classify`: calls a private n8n classifier when configured, otherwise uses the deterministic local classifier.
- `GET /api/analytics`: calls the private analytics webhook when configured and returns demo fallback data on failure.
- `GET /api/status`: reports configuration, reachability, and demo/hybrid/live mode.

## Deploy on Vercel

1. Push this folder to a GitHub repository.
2. Import the repository in Vercel.
3. Use the Next.js framework preset.
4. Add the environment variables in Project Settings.
5. Deploy.

For a public portfolio deployment, set `NEXT_PUBLIC_DEMO_MODE=true` and leave private webhook values blank. Add private URLs only after the n8n endpoints are protected.

## Recruiter demo

1. Open the masthead and explain the safe public/private boundary.
2. Click **Run Recruiter Demo**.
3. Let the execution timeline complete and open the highlighted urgent email.
4. Show the dashboard, action queue, and run ID.
5. Classify one business specimen in **Use Your Own Email**.
6. Explain the Gmail → n8n → Ollama → Sheets → webhook → Next.js architecture.
7. Close with the business-impact metrics.

See [docs/recruiter-demo-script.md](docs/recruiter-demo-script.md) for the full 90-second script.

## Security and privacy

- All n8n calls happen in server routes.
- `N8N_WEBHOOK_SECRET` is never included in client-side code.
- The raw n8n workflow export is intentionally excluded because it contains credential references, label IDs, Sheet IDs, webhook IDs, and instance metadata.
- Protect public webhooks, remove debug Sheet rows, validate requests, and rate-limit production endpoints.

The private workflow remains the backend source of truth. Follow the live integration guide and import the original workflow only inside your private n8n instance.

## Documentation

- [Architecture](docs/architecture.md)
- [Live integration guide](docs/live-integration-guide.md)
- [n8n workflow explanation](docs/n8n-workflow-explanation.md)
- [Recruiter demo script](docs/recruiter-demo-script.md)
