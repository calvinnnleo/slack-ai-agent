# Slack AI Agent - Lead Qualification Bot

An AI-powered Slack bot that automatically researches and qualifies new community members when they join, using Groq (OpenAI-compatible) and PostgreSQL.

## Features
- Detects new members via Slack Events (`team_join` / `member_joined_channel`)
- Scrapes company website if they use a non-personal email domain
- Looks up their GitHub profile
- Uses Groq API (`openai/gpt-oss-20b`) to calculate a fit score (0-100) based on business context
- Saves results to a PostgreSQL database
- Posts a beautiful report to a private Slack channel using Block Kit

## Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Environment Variables**
   Copy `.env.example` to `.env` and fill in the values.
   - You need a Slack App with Bot Token, Signing Secret, and App-Level Token (for Socket Mode).
   - You need a Groq API Key.
   - You need a PostgreSQL connection URL.

3. **Run Locally**
   ```bash
   npm run dev
   ```

## Development
To test the analysis without waiting for a new user to join, hit the test endpoint with a valid Slack User ID:
```
http://localhost:3000/test-analyze-member?userId=U0XXXXXXX
```

## Deployment
This project includes a `render.yaml` blueprint for automatic deployment to Render, including a free PostgreSQL database.
