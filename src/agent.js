import { App } from '@slack/bolt';
import { config } from './config.js';
import { doBasicResearch } from './research.js';
import { analyzeWithAI } from './ai.js';
import { getMemberBySlackId, saveMemberAnalysis } from './db.js';
import { buildAnalysisMessage, getScoreColor } from './slack-blocks.js';

export class SlackAiAgent {
  constructor() {
    this.app = new App({
      token: config.slack.botToken,
      signingSecret: config.slack.signingSecret,
      appToken: config.slack.appToken,
      socketMode: !!config.slack.appToken, // Use Socket Mode if app token is provided
      port: config.server.port
    });
    
    this.setupEvents();
  }

  setupEvents() {
    console.log('[Agent] Setting up Slack event listeners...');
    
    this.app.event('team_join', async ({ event }) => {
      console.log(`[Event] team_join triggered for user: ${event.user.id}`);
      await this.handleNewMember(event.user.id);
    });

    this.app.event('member_joined_channel', async ({ event }) => {
      console.log(`[Event] member_joined_channel triggered for user: ${event.user}`);
      await this.handleNewMember(event.user);
    });
  }

  async start() {
    await this.app.start();
    const mode = config.slack.appToken ? 'Socket Mode' : 'HTTP Mode';
    console.log(`⚡️ Slack app is running in ${mode} on port ${config.server.port}!`);
  }

  async handleNewMember(userId) {
    console.log(`\n--- Starting analysis for user: ${userId} ---`);

    // 1. Cek apakah sudah pernah dianalisis
    const existing = await getMemberBySlackId(userId);
    if (existing) {
      console.log(`[Agent] User ${userId} already analyzed. Skipping.`);
      return;
    }

    try {
      // 2. Ambil info user dari Slack
      const userInfoRes = await this.app.client.users.info({
        user: userId
      });

      if (!userInfoRes.ok) {
        console.error(`[Agent] Failed to fetch user info: ${userInfoRes.error}`);
        return;
      }

      const user = userInfoRes.user;
      
      // Don't analyze bots
      if (user.is_bot) {
        console.log(`[Agent] User ${userId} is a bot. Skipping.`);
        return;
      }

      const memberData = {
        slackUserId: userId,
        email: user.profile.email,
        realName: user.profile.real_name,
        displayName: user.profile.display_name,
        title: user.profile.title
      };

      console.log(`[Agent] Member Data: ${JSON.stringify(memberData)}`);

      // 3. Do Basic Research
      const researchData = await doBasicResearch(
        memberData.email, 
        memberData.displayName, 
        memberData.realName
      );

      // 4. Analyze with AI
      const analysis = await analyzeWithAI(memberData, researchData);
      
      const completeData = {
        ...memberData,
        ...researchData,
        analysis
      };

      // 5. Save to Database
      await saveMemberAnalysis(completeData);

      // 6. Post to private channel
      await this.postAnalysisToChannel(memberData, analysis, researchData);

      console.log(`--- Finished analysis for user: ${userId} ---\n`);
    } catch (error) {
      console.error(`[Agent] Error processing new member ${userId}:`, error);
    }
  }

  async postAnalysisToChannel(memberData, analysis, researchData) {
    if (!config.slack.analysisChannelId) {
      console.warn('[Agent] SLACK_ANALYSIS_CHANNEL_ID not set. Cannot post report.');
      return;
    }

    try {
      const blocks = buildAnalysisMessage(memberData, analysis, researchData);
      const color = getScoreColor(analysis.fit_score);

      await this.app.client.chat.postMessage({
        channel: config.slack.analysisChannelId,
        text: `New member analysis for ${memberData.realName || 'Unknown'} (Score: ${analysis.fit_score})`, // Fallback text
        attachments: [
          {
            color: color,
            blocks: blocks
          }
        ]
      });

      console.log(`[Agent] Successfully posted analysis report to channel ${config.slack.analysisChannelId}`);
    } catch (error) {
      console.error('[Agent] Failed to post message to Slack:', error);
    }
  }
}
