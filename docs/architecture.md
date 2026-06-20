# Architecture

## Public demo flow

```text
Generated / pasted / CSV email
  → deterministic intent classifier
  → priority and sentiment rules
  → shared classification schema
  → session analytics
  → Next.js dashboard
```

This flow requires no Gmail login, OAuth grant, n8n instance, Google Sheet, or LLM service.

## Private Gmail flow

```text
Unread Gmail inbox
  → n8n Gmail Trigger (every five minutes)
  → full Gmail message fetch
  → subject / sender / body extraction
  → Ollama Llama 3.1 classifier
  → defensive JSON parser
  → normalized category
  → category Switch
  → Gmail label
  → Google Sheets log
  → mark message read
```

## Analytics flow

```text
Next.js /api/analytics
  → server-side authenticated request
  → n8n email-analytics webhook
  → Google Sheets rows
  → category and period filter
  → counts + email records
  → normalized dashboard response
```

## Shared schema

Both modes use `category`, `confidence`, `reason`, and `suggested_action`. The public product enriches that contract with `priority`, `sentiment`, `suggested_reply`, `run_id`, and business impact.

## Security boundary

The browser calls only same-origin Next.js routes. Webhook URLs and `N8N_WEBHOOK_SECRET` are read server-side. Gmail credentials remain inside n8n.

## Fallback behavior

- No webhook URLs: complete demo mode.
- Configured but unreachable analytics: return safe fallback data.
- No classify webhook or failed request: use the local deterministic classifier.
- Status endpoint: report demo, hybrid, or live without revealing secret values.
