import axios from 'axios';

const FREE_EMAIL_DOMAINS = [
  'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com',
  'aol.com', 'icloud.com', 'mail.com', 'protonmail.com',
  'yandex.com', 'zoho.com', 'live.com'
];

export function isPersonalEmail(email) {
  if (!email) return true;
  const domain = email.split('@')[1]?.toLowerCase();
  if (!domain) return true;
  return FREE_EMAIL_DOMAINS.includes(domain);
}

export function extractDomain(email) {
  if (!email) return null;
  return email.split('@')[1]?.toLowerCase();
}

export async function researchCompanyWebsite(domain) {
  if (!domain) return null;
  
  try {
    const url = `https://${domain}`;
    console.log(`[Research] Scraping website: ${url}`);
    
    const response = await axios.get(url, {
      timeout: 5000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });
    
    const html = response.data;
    
    // Simple regex-based extraction (lighter than cheerio for basic needs)
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : 'Unknown Title';
    
    const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["'][^>]*>/i) || 
                      html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']description["'][^>]*>/i);
    const description = descMatch ? descMatch[1].trim() : '';
    
    // Extract a snippet of text from body (stripping tags)
    const bodyMatch = html.match(/<body[^>]*>([\s\S]+?)<\/body>/i);
    let textSnippet = '';
    if (bodyMatch) {
      // Remove scripts and styles, then strip remaining tags
      textSnippet = bodyMatch[1]
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .substring(0, 500)
        .trim();
    }
    
    return {
      title,
      description,
      textSnippet: textSnippet ? `${textSnippet}...` : 'No clear text content found.'
    };
  } catch (error) {
    console.warn(`[Research] Failed to scrape ${domain}: ${error.message}`);
    return null;
  }
}

export async function researchGitHubProfile(query) {
  if (!query) return null;
  
  // Clean up query: user might provide full name, just take first part or try as is
  // A simple strategy is to try searching GitHub users
  try {
    console.log(`[Research] Searching GitHub for: ${query}`);
    const searchUrl = `https://api.github.com/search/users?q=${encodeURIComponent(query)}&per_page=1`;
    
    const searchRes = await axios.get(searchUrl, {
      timeout: 5000,
      headers: { 'User-Agent': 'Slack-AI-Agent-Bot' }
    });
    
    if (searchRes.data.items && searchRes.data.items.length > 0) {
      const user = searchRes.data.items[0];
      const username = user.login;
      
      const profileUrl = `https://api.github.com/users/${username}`;
      const profileRes = await axios.get(profileUrl, {
        timeout: 5000,
        headers: { 'User-Agent': 'Slack-AI-Agent-Bot' }
      });
      
      const p = profileRes.data;
      return {
        username: p.login,
        name: p.name,
        company: p.company,
        bio: p.bio,
        public_repos: p.public_repos,
        followers: p.followers,
        url: p.html_url
      };
    }
    return null;
  } catch (error) {
    console.warn(`[Research] GitHub API error: ${error.message}`);
    return null;
  }
}

export async function doBasicResearch(email, displayName, realName) {
  console.log(`[Research] Starting research for ${email || displayName}`);
  
  let companyDomain = null;
  let companyInfo = null;
  const isPersonal = isPersonalEmail(email);
  
  if (email && !isPersonal) {
    companyDomain = extractDomain(email);
    if (companyDomain) {
      companyInfo = await researchCompanyWebsite(companyDomain);
    }
  }
  
  // Try to find GitHub profile using real name, display name, or email prefix
  const searchName = realName || displayName || (email ? email.split('@')[0] : null);
  let githubProfile = null;
  if (searchName) {
     githubProfile = await researchGitHubProfile(searchName);
  }
  
  return {
    isPersonalEmail: isPersonal,
    companyDomain,
    companyInfo: companyInfo ? JSON.stringify(companyInfo) : null,
    githubProfile: githubProfile ? JSON.stringify(githubProfile) : null
  };
}
