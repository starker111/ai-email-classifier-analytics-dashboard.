# AI Email Classifier and Analytics Dashboard

This project is an AI-powered email automation and analytics system built with n8n, Gmail, Ollama, Google Sheets, and a custom frontend dashboard.

The system automatically classifies incoming Gmail emails into categories such as inquiry, complaint, booking, and random. It applies Gmail labels, logs the results into Google Sheets, and provides a web dashboard where users can query classified emails by category and time period.

## Features

- Automatically detects new Gmail emails
- Classifies emails using a local Ollama LLM
- Categories: Inquiry, Complaint, Booking, Random
- Applies Gmail labels based on classification
- Logs classification results into Google Sheets
- Marks processed emails as read
- Provides a frontend analytics dashboard
- Uses n8n Webhook API to fetch classified email insights
- Displays counts and email details in a clean UI

## Tech Stack

- n8n
- Gmail API
- Google Sheets
- Ollama
- Llama 3.2
- HTML
- CSS
- JavaScript
- Webhooks

## Project Architecture

```text
Gmail
↓
n8n Gmail Trigger
↓
Ollama AI Classifier
↓
Switch Routing
↓
Gmail Labels
↓
Google Sheets Log
↓
Frontend Dashboard via Webhook