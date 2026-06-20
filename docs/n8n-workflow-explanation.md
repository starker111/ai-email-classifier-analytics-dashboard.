# n8n Workflow Explanation

This document is based on `Autonomous-Business-Workflow-Bot.json`.

## Gmail classification branch

1. **Gmail Trigger - New Email** polls `is:unread in:inbox` every five minutes.
2. **Get a message** fetches the complete Gmail message.
3. **Edit Fields - Prepare Email Text** extracts `email_subject`, `email_from`, `email_body`, and a combined `email_for_ai`.
4. **Ollama Chat Model - Local Classifier** supplies `llama3.1:latest`.
5. **Basic LLM Chain - Classify Email** requests raw JSON with category, confidence, reason, and suggested action.
6. **Code - Parse AI JSON** removes Markdown fences, extracts the JSON object, validates the category, and supplies safe parsing fallbacks.
7. **Edit Fields - Normalize Classification** lowercases and exposes the result.
8. **Switch - Route by Email Category** routes inquiry, complaint, booking, and random.
9. Gmail nodes apply the relevant category label.
10. **Google Sheets - Log Classification** appends timestamp, sender, subject, category, confidence, reason, action, and message ID.
11. **Gmail - Mark Email as Read** completes the processing path.

## Analytics branch

1. A POST webhook listens at `email-analytics`.
2. The query node normalizes `question`, `category`, and `period`.
3. Google Sheets rows are loaded.
4. The code node normalizes column names, filters rows, counts categories, and returns matching emails.
5. The response node returns JSON.

## Recommended fixes

- Booking currently uses `= {{ $json.category }}`. Change it to `={{ $json.category }}` so strict matching is not affected by the extra leading space.
- Random currently compares with `Random`. Change it to lowercase `random` because the parser normalizes categories to lowercase.
- Protect the webhook before public use.
- Remove `debug_first_sheet_row` from production responses.
- Do not expose public Gmail OAuth in this portfolio demo.
- Sanitize credential IDs, label IDs, Sheet IDs, webhook IDs, and instance metadata before publishing the workflow export.
