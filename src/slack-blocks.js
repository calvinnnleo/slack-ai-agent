export function getScoreColor(score) {
  if (score >= 70) return '#2ecc71'; // Green - Hot
  if (score >= 40) return '#f39c12'; // Yellow - Warm
  return '#e74c3c'; // Red - Cold
}

export function buildAnalysisMessage(memberData, analysis, researchData) {
  const blocks = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: '🔍 New Member Analysis',
        emoji: true
      }
    },
    {
      type: 'divider'
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*Member Info:*\n*Name:* ${memberData.realName || memberData.displayName || 'Unknown'}\n*Email:* ${memberData.email || 'Hidden'}\n*Title:* ${memberData.title || 'N/A'}`
      }
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*Summary:* ${analysis.member_summary}`
      }
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*Fit Score:* ${analysis.fit_score}/100\n*Action:* \`${analysis.recommended_action}\``
      }
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*AI Reason:*\n${analysis.fit_reason}`
      }
    }
  ];

  if (analysis.key_insights && analysis.key_insights.length > 0) {
    const insightsList = analysis.key_insights.map(i => `• ${i}`).join('\n');
    blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*Key Insights:*\n${insightsList}`
      }
    });
  }

  // Add research info if available
  const researchTexts = [];
  if (researchData.companyDomain) {
    researchTexts.push(`*Company Domain:* ${researchData.companyDomain}`);
  }
  if (researchData.githubProfile) {
    try {
      const gh = JSON.parse(researchData.githubProfile);
      researchTexts.push(`*GitHub:* <${gh.url}|@${gh.username}> (${gh.followers} followers, ${gh.public_repos} repos)`);
    } catch(e) {
      // Ignored
    }
  }

  if (researchTexts.length > 0) {
    blocks.push({
      type: 'divider'
    });
    blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*Research Data:*\n${researchTexts.join('\n')}`
      }
    });
  }

  blocks.push({
    type: 'context',
    elements: [
      {
        type: 'plain_text',
        text: `Analyzed by AI Agent | ${new Date().toISOString()}`,
        emoji: true
      }
    ]
  });

  return blocks;
}
