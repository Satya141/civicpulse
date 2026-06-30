import { GoogleGenerativeAI } from '@google/generative-ai';
import { AIAnalysis, IssueCategory, IssueSeverity } from '@/types';

const HYDERABAD_AUTHORITIES: Record<IssueCategory, { authority: string; contact: string }> = {
  pothole: { authority: 'GHMC Roads Department', contact: '040-23225050' },
  water_leakage: { authority: 'HMWS&SB (Hyderabad Metro Water)', contact: '155313' },
  streetlight: { authority: 'TSSPDCL / GHMC Electrical Wing', contact: '1912' },
  garbage: { authority: 'GHMC Sanitation Department', contact: '1800-425-5075' },
  sewage: { authority: 'HMWS&SB Sewerage Division', contact: '155313' },
  road_damage: { authority: 'GHMC Roads & Buildings', contact: '040-23225050' },
  encroachment: { authority: 'GHMC Enforcement', contact: '040-23225000' },
  other: { authority: 'GHMC Control Room', contact: '040-21111111' },
};

const RESOLUTION_DAYS: Record<IssueCategory, Record<IssueSeverity, number>> = {
  pothole: { critical: 2, high: 5, medium: 10, low: 20 },
  water_leakage: { critical: 1, high: 2, medium: 5, low: 10 },
  streetlight: { critical: 2, high: 5, medium: 7, low: 15 },
  garbage: { critical: 1, high: 1, medium: 3, low: 5 },
  sewage: { critical: 1, high: 3, medium: 7, low: 14 },
  road_damage: { critical: 3, high: 7, medium: 15, low: 30 },
  encroachment: { critical: 5, high: 10, medium: 20, low: 30 },
  other: { critical: 3, high: 7, medium: 14, low: 30 },
};

export function analyzeIssueWithKeywords(description: string): AIAnalysis {
  const text = description.toLowerCase();

  const category: IssueCategory = (() => {
    if (/pothole|pot.hole/.test(text)) return 'pothole';
    if (/water|leak|pipe|burst/.test(text)) return 'water_leakage';
    if (/light|streetlight|street.light|lamp/.test(text)) return 'streetlight';
    if (/garbage|trash|waste|litter|rubbish|dump/.test(text)) return 'garbage';
    if (/sewage|sewer|drain|drainage/.test(text)) return 'sewage';
    if (/encroach|illegal.construct|illegal.build|occupy|obstruct/.test(text)) return 'encroachment';
    if (/road|pavement|crack|surface/.test(text)) return 'road_damage';
    return 'other';
  })();

  const severity: IssueSeverity = (() => {
    if (/accident|danger|injur|emergency|critical|severe/.test(text)) return 'critical';
    if (/deep|large|major|burst|flood|week|days|urgent/.test(text)) return 'high';
    return 'medium';
  })();

  const auth = HYDERABAD_AUTHORITIES[category] || HYDERABAD_AUTHORITIES.other;

  return {
    category,
    severity,
    confidence: 0.85,
    description: `${category.replace(/_/g, ' ')} issue reported. Keyword-based classification used.`,
    estimatedResolutionDays: RESOLUTION_DAYS[category]?.[severity] || 7,
    authority: auth.authority,
    authorityContact: auth.contact,
    suggestedAction: `Please inspect and resolve the reported ${category.replace(/_/g, ' ')} issue at the mentioned location.`,
    tags: [category.replace(/_/g, '-'), 'civic-issue', 'hyderabad'],
  };
}

export async function analyzeIssueWithGemini(
  description: string,
  imageBase64?: string,
  language?: string
): Promise<AIAnalysis> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('Gemini API key not configured');

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const langNote = language && language !== 'en-IN'
    ? `The citizen may have reported in Telugu (తెలుగు), Urdu (اردو), Hindi (हिंदी) or English. Understand local Hyderabad context, local area names like Jubilee Hills, Banjara Hills, Madhapur, Kukatpally, Mehdipatnam, and local terminology. Detected language code: ${language}.`
    : 'The citizen may have reported in Telugu (తెలుగు), Urdu (اردو), Hindi (हिंदी) or English. Understand local Hyderabad context, local area names like Jubilee Hills, Banjara Hills, Madhapur, Kukatpally, Mehdipatnam, and local terminology.';

  const prompt = `You are CivicPulse AI, an expert at analyzing urban infrastructure issues in Hyderabad, India.

${langNote}

Analyze this civic issue report and respond ONLY with valid JSON (no markdown, no backticks):

Issue Description: "${description}"

Return this exact JSON structure:
{
  "category": "pothole|water_leakage|streetlight|garbage|sewage|road_damage|encroachment|other",
  "severity": "low|medium|high|critical",
  "confidence": 0.0-1.0,
  "description": "Brief technical assessment of the issue (1-2 sentences)",
  "suggestedAction": "Specific actionable recommendation for the authority",
  "tags": ["tag1", "tag2", "tag3"]
}

Severity guide: critical=immediate danger to life/property, high=major inconvenience/safety risk, medium=moderate impact, low=minor issue`;

  const parts: (string | { inlineData: { mimeType: string; data: string } })[] = [prompt];

  if (imageBase64) {
    const base64Data = imageBase64.replace(/^data:image\/[a-z]+;base64,/, '');
    parts.push({
      inlineData: {
        mimeType: 'image/jpeg',
        data: base64Data,
      },
    });
  }

  const result = await model.generateContent(parts as Parameters<typeof model.generateContent>[0]);
  const text = result.response.text().trim();

  let parsed;
  try {
    const clean = text.replace(/```json|```/g, '').trim();
    parsed = JSON.parse(clean);
  } catch {
    parsed = {
      category: 'other' as IssueCategory,
      severity: 'medium' as IssueSeverity,
      confidence: 0.7,
      description: description,
      suggestedAction: 'Please review and assign to appropriate department.',
      tags: ['civic-issue', 'hyderabad'],
    };
  }

  const category = parsed.category as IssueCategory;
  const severity = parsed.severity as IssueSeverity;
  const auth = HYDERABAD_AUTHORITIES[category] || HYDERABAD_AUTHORITIES.other;

  return {
    category,
    severity,
    confidence: parsed.confidence || 0.85,
    description: parsed.description || description,
    estimatedResolutionDays: RESOLUTION_DAYS[category]?.[severity] || 7,
    authority: auth.authority,
    authorityContact: auth.contact,
    suggestedAction: parsed.suggestedAction || 'Review and action required',
    tags: parsed.tags || ['civic-issue'],
  };
}

export function generateComplaintDraft(issue: {
  title: string;
  description: string;
  location: { address: string; ward?: string };
  aiAnalysis: AIAnalysis;
}): string {
  const today = new Date().toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric'
  });

  return `To,
The ${issue.aiAnalysis.authority},
Greater Hyderabad Municipal Corporation,
Hyderabad, Telangana.

Subject: Urgent Complaint Regarding ${issue.title}

Respected Sir/Madam,

I am writing to bring to your immediate attention a civic issue at ${issue.location.address}${issue.location.ward ? ` (${issue.location.ward})` : ''} that requires urgent intervention.

Issue Details:
- Issue Type: ${issue.aiAnalysis.category.replace(/_/g, ' ').toUpperCase()}
- Severity: ${issue.aiAnalysis.severity.toUpperCase()}
- Description: ${issue.description}

AI Assessment: ${issue.aiAnalysis.description}

Recommended Action: ${issue.aiAnalysis.suggestedAction}

This issue has been rated as "${issue.aiAnalysis.severity}" severity and is estimated to require resolution within ${issue.aiAnalysis.estimatedResolutionDays} working days. I kindly request that your department take immediate action to address this matter.

Please acknowledge this complaint and provide a timeline for resolution.

Reported via CivicPulse — Hyderabad Citizen Issue Platform
Date: ${today}

Thank you for your prompt attention to this matter.

Yours faithfully,
A Concerned Citizen of Hyderabad`;
}
