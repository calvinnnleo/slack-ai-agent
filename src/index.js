import express from 'express';
import { SlackAiAgent } from './agent.js';
import { initDatabase } from './db.js';
import { config } from './config.js';

// Setup Express for health checks and testing
const expressApp = express();

expressApp.get('/', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

let agentInstance = null;

// Test endpoint (only enabled in development)
if (config.server.nodeEnv === 'development') {
  expressApp.get('/test-analyze-member', async (req, res) => {
    const { userId } = req.query;
    
    if (!userId) {
      return res.status(400).json({ error: 'Missing userId query parameter' });
    }
    
    if (!agentInstance) {
      return res.status(500).json({ error: 'Agent not initialized yet' });
    }

    // Run asynchronously to not block the response
    agentInstance.handleNewMember(userId).catch(console.error);
    
    res.json({
      message: `Analysis triggered for user ${userId}. Check logs and Slack channel for results.`
    });
  });
}

async function bootstrap() {
  console.log('🚀 Starting Slack AI Agent...');

  // Initialize DB connection
  await initDatabase();

  // Create and start the Slack bot
  try {
    agentInstance = new SlackAiAgent();
    await agentInstance.start();
  } catch (error) {
    console.error('Failed to start Slack App:', error);
    process.exit(1);
  }

  // If NOT using Socket Mode, Bolt app will listen on the port, so we don't start Express on the same port.
  // Bolt has a built-in Express receiver. 
  // For simplicity, if we use App Token (Socket Mode), we can start our own Express server for health check.
  if (config.slack.appToken) {
    const port = config.server.port || 3000;
    expressApp.listen(port, () => {
      console.log(`🩺 Health check server running on port ${port}`);
    });
  } else {
    console.log('Using HTTP Mode (Bolt handles HTTP requests).');
  }
}

bootstrap();
