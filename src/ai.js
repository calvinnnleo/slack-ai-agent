import { ChatOpenAI } from '@langchain/openai';
import { PromptTemplate } from '@langchain/core/prompts';
import { JsonOutputParser } from '@langchain/core/output_parsers';
import { config } from './config.js';

export async function analyzeWithAI(memberData, researchData) {
  if (!config.groq.apiKey) {
    console.warn('[AI] Groq API Key is missing. Returning mock analysis.');
    return getMockAnalysis();
  }

  console.log(`[AI] Analyzing member ${memberData.email || memberData.displayName} using Groq API...`);

  try {
    // Configure LangChain ChatOpenAI to use Groq API
    const model = new ChatOpenAI({
      apiKey: config.groq.apiKey,
      configuration: {
        baseURL: "https://api.groq.com/openai/v1"
      },
      modelName: "openai/gpt-oss-20b",
      temperature: 0.3,
    });

    const parser = new JsonOutputParser();

    const template = `
You are an expert sales analyst AI. Analyze the following new Slack community member 
and determine how well they fit as a potential customer/partner for our business.

Our Business: {businessDescription}

Member Information:
- Name: {realName}
- Display Name: {displayName}
- Title/Role: {title}
- Email: {email}

Research Results:
- Company Domain: {companyDomain}
- Company Website Info: {companyInfo}
- GitHub Profile: {githubProfile}

Based on this information, provide your analysis in the following JSON format ONLY:
{{
  "fit_score": <number between 0 and 100>,
  "fit_reason": "<2-3 sentence explanation of why they got this score>",
  "recommended_action": "<one of: 'REACH_OUT_IMMEDIATELY', 'NURTURE', 'MONITOR', 'LOW_PRIORITY'>",
  "key_insights": ["<insight 1>", "<insight 2>", "<insight 3>"],
  "member_summary": "<1 sentence summary of who this person is>"
}}
    `;

    const prompt = PromptTemplate.fromTemplate(template);

    const chain = prompt.pipe(model).pipe(parser);

    const result = await chain.invoke({
      businessDescription: config.business.description,
      realName: memberData.realName || 'Unknown',
      displayName: memberData.displayName || 'Unknown',
      title: memberData.title || 'Unknown',
      email: memberData.email || 'Unknown',
      companyDomain: researchData.companyDomain || 'N/A',
      companyInfo: researchData.companyInfo || 'No website info available',
      githubProfile: researchData.githubProfile || 'No GitHub profile found'
    });

    console.log(`[AI] Analysis complete. Score: ${result.fit_score}`);
    return result;

  } catch (error) {
    console.error('[AI] Analysis failed:', error);
    return getMockAnalysis(error.message);
  }
}

function getMockAnalysis(errorMessage = 'Error calling AI API') {
  return {
    fit_score: 0,
    fit_reason: `Analysis failed: ${errorMessage}`,
    recommended_action: 'MONITOR',
    key_insights: ['Could not complete AI analysis.'],
    member_summary: 'Analysis unavailable due to error.'
  };
}
