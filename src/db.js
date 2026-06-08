import pg from 'pg';
import { config } from './config.js';

const { Pool } = pg;

// Create connection pool if DATABASE_URL is provided
let pool = null;

if (config.database.url) {
  pool = new Pool({
    connectionString: config.database.url,
    ssl: {
      rejectUnauthorized: false // Required for Render and many cloud providers
    }
  });

  pool.on('error', (err) => {
    console.error('Unexpected error on idle PostgreSQL client', err);
  });
} else {
  console.warn('[WARNING] No DATABASE_URL provided. Database features will be disabled.');
}

export async function initDatabase() {
  if (!pool) return;

  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS analyzed_members (
      id SERIAL PRIMARY KEY,
      slack_user_id VARCHAR(50) UNIQUE NOT NULL,
      email VARCHAR(255),
      real_name VARCHAR(255),
      display_name VARCHAR(255),
      title VARCHAR(255),
      company_domain VARCHAR(255),
      company_info TEXT,
      github_profile TEXT,
      fit_score INTEGER,
      fit_reason TEXT,
      recommended_action VARCHAR(50),
      key_insights TEXT,
      raw_ai_response JSONB,
      analyzed_at TIMESTAMP DEFAULT NOW(),
      created_at TIMESTAMP DEFAULT NOW()
    );
  `;

  try {
    await pool.query(createTableQuery);
    console.log('✅ Database initialized and verified.');
  } catch (error) {
    console.error('❌ Failed to initialize database:', error.message);
  }
}

export async function getMemberBySlackId(slackUserId) {
  if (!pool) return null;
  try {
    const result = await pool.query(
      'SELECT * FROM analyzed_members WHERE slack_user_id = $1',
      [slackUserId]
    );
    return result.rows[0];
  } catch (error) {
    console.error('Database read error:', error);
    return null;
  }
}

export async function saveMemberAnalysis(data) {
  if (!pool) return;
  
  const query = `
    INSERT INTO analyzed_members (
      slack_user_id, email, real_name, display_name, title,
      company_domain, company_info, github_profile,
      fit_score, fit_reason, recommended_action, key_insights, raw_ai_response
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13
    )
    ON CONFLICT (slack_user_id) DO UPDATE SET
      fit_score = EXCLUDED.fit_score,
      fit_reason = EXCLUDED.fit_reason,
      recommended_action = EXCLUDED.recommended_action,
      key_insights = EXCLUDED.key_insights,
      raw_ai_response = EXCLUDED.raw_ai_response,
      analyzed_at = NOW();
  `;

  const values = [
    data.slackUserId,
    data.email,
    data.realName,
    data.displayName,
    data.title,
    data.companyDomain,
    data.companyInfo,
    data.githubProfile,
    data.analysis.fit_score,
    data.analysis.fit_reason,
    data.analysis.recommended_action,
    JSON.stringify(data.analysis.key_insights),
    JSON.stringify(data.analysis)
  ];

  try {
    await pool.query(query, values);
    console.log(`✅ Saved analysis for user ${data.slackUserId}`);
  } catch (error) {
    console.error('Database write error:', error);
  }
}
