# Setup Guide — AI Email Classifier and Analytics Dashboard

This guide explains how to set up and run the AI Email Classifier and Analytics Dashboard project.

The project has two workflows:

1. Gmail Email Classifier Workflow  
2. Email Analytics Dashboard Workflow

---

## 1. Project Overview

This project uses n8n to automate email classification and analytics.

The system:

- Reads new emails from Gmail
- Classifies each email using a local Ollama LLM
- Applies Gmail labels based on category
- Logs results into Google Sheets
- Marks processed emails as read
- Provides a frontend dashboard to query classified emails
- Uses an n8n Webhook to return analytics data to the frontend

---

## 2. Tech Stack

- n8n
- Gmail API
- Google Sheets API
- Ollama
- Llama 3.2
- HTML
- CSS
- JavaScript
- Google Sheets
- Webhooks

---

## 3. Prerequisites

Install these before running the project:

- Node.js
- n8n
- Ollama
- Git
- Python
- Google account
- Gmail test account
- Google Sheets access

---

## 4. Install n8n

Install n8n globally:

```bash
npm install n8n -g