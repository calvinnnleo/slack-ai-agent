import * as dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

const requiredEnvs = [
  'SLACK_BOT_TOKEN',
  'SLACK_SIGNING_SECRET',
  'SLACK_ANALYSIS_CHANNEL_ID',
  'GROQ_API_KEY'
];

// Check for required environment variables
for (const env of requiredEnvs) {
  if (!process.env[env]) {
    console.warn(`[WARNING] Missing environment variable: ${env}`);
  }
}

export const config = {
  slack: {
    botToken: process.env.SLACK_BOT_TOKEN,
    signingSecret: process.env.SLACK_SIGNING_SECRET,
    appToken: process.env.SLACK_APP_TOKEN,
    analysisChannelId: process.env.SLACK_ANALYSIS_CHANNEL_ID,
  },
  groq: {
    apiKey: process.env.GROQ_API_KEY,
  },
  database: {
    url: process.env.DATABASE_URL,
  },
  server: {
    port: process.env.PORT || 3000,
    nodeEnv: process.env.NODE_ENV || 'development',
  },
  business: {
    description: process.env.BUSINESS_DESCRIPTION || 'We provide products and services to businesses and consumers.',
  }
};
