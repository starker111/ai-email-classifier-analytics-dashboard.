# Project Summary — AI Email Classifier and Analytics Dashboard

## Project Name

AI Email Classifier and Analytics Dashboard

---

## Problem Statement

Businesses and individuals receive many emails every day. Manually reading, categorizing, and tracking emails can be time-consuming. Important messages like booking requests, customer complaints, and business inquiries can easily be missed or delayed.

This project solves that problem by automating email classification and creating a dashboard to analyze email activity.

---

## Solution

I built an AI-powered email automation system using n8n, Gmail, Ollama, Google Sheets, and a custom frontend dashboard.

The system automatically reads new Gmail emails, classifies them into business categories using a local LLM, applies Gmail labels, logs the classification into Google Sheets, and provides a dashboard where users can view email analytics.

---

## What I Built

The project contains two workflows.

---

## Workflow 1: Gmail Email Classifier

This workflow detects new Gmail emails and classifies them automatically.

### Steps

```text
New Gmail email received
↓
n8n Gmail Trigger starts workflow
↓
Email subject, sender, and body are extracted
↓
Ollama local LLM classifies the email
↓
Classification output is parsed into JSON
↓
Switch node routes email by category
↓
Gmail label is applied
↓
Result is logged into Google Sheets
↓
Email is marked as read