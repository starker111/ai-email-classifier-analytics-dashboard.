# Live n8n Integration Guide

1. Host n8n on a reachable HTTPS domain, or keep it local for a private demonstration.
2. Import the workflow JSON into n8n.
3. Create and connect the Gmail OAuth credential.
4. Create and connect the Google Sheets credential.
5. Verify Gmail label mappings and the destination Sheet columns.
6. Apply the booking and random Switch fixes documented in `n8n-workflow-explanation.md`.
7. Protect the analytics webhook by checking a shared secret or signature.
8. Activate the workflow.
9. Copy the production URL for the `email-analytics` webhook.
10. Set `N8N_ANALYTICS_WEBHOOK_URL` and `N8N_WEBHOOK_SECRET` in `.env.local` or Vercel.
11. Optionally create a private classification webhook and set `N8N_CLASSIFY_WEBHOOK_URL`.
12. Redeploy or restart the Next.js server, then click **Check Backend Connection**.

Do not place Gmail, Sheet, OAuth, or n8n secret values in `NEXT_PUBLIC_` variables. The current workflow analytics response includes debug row data; remove it before public production use.
