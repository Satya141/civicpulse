import { NextResponse } from 'next/server';
import { getEscalationCandidates } from '@/lib/store';
import { GoogleGenerativeAI } from '@google/generative-ai';

const ESCALATION_AUTHORITIES: Record<string, string> = {
  'GHMC Roads Department': 'Commissioner, GHMC',
  'HMWS&SB (Hyderabad Metro Water)': 'Managing Director, HMWS&SB',
  'TSSPDCL / GHMC Electrical Wing': 'Chief Engineer, TSSPDCL',
  'GHMC Sanitation Department': 'Director, GHMC Sanitation',
  'HMWS&SB Sewerage Division': 'Managing Director, HMWS&SB',
  'GHMC Roads & Buildings': 'Commissioner, GHMC',
  'GHMC Enforcement': 'Commissioner, GHMC',
  'GHMC Control Room': 'Commissioner, GHMC',
};

export async function GET() {
  try {
    const candidates = getEscalationCandidates();

    if (candidates.length === 0) return NextResponse.json({ escalations: [] });

    const apiKey = process.env.GEMINI_API_KEY;
    const escalations = await Promise.all(
      candidates.map(async (issue) => {
        const hoursOpen = Math.round((Date.now() - new Date(issue.reportedAt).getTime()) / 3600000);
        const daysOpen = Math.floor(hoursOpen / 24);
        const escalationAuthority = ESCALATION_AUTHORITIES[issue.aiAnalysis.authority] || 'Commissioner, GHMC';

        let escalationLetter = '';
        if (apiKey) {
          try {
            const genAI = new GoogleGenerativeAI(apiKey);
            const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
            const prompt = `Write a formal escalation letter for an unresolved civic issue in Hyderabad.

Issue: ${issue.title}
Location: ${issue.location.address} (${issue.location.ward})
Reported: ${daysOpen} days ago
Severity: ${issue.severity}
Original Authority: ${issue.aiAnalysis.authority}
Escalating To: ${escalationAuthority}
AI Assessment: ${issue.aiAnalysis.description}

Write a firm but professional 150-word escalation letter. Include specific days unresolved, demand immediate action within 24 hours, mention citizen safety impact. Sign as "CivicPulse AI Escalation System".`;

            const result = await model.generateContent(prompt);
            escalationLetter = result.response.text();
          } catch {
            escalationLetter = generateFallback(issue, daysOpen, escalationAuthority);
          }
        } else {
          escalationLetter = generateFallback(issue, daysOpen, escalationAuthority);
        }

        return { issue, hoursOpen, daysOpen, escalationAuthority, escalationLetter, urgencyScore: issue.severity === 'critical' ? 100 : 80 };
      })
    );

    return NextResponse.json({ escalations });
  } catch (error) {
    console.error('Escalation error:', error);
    return NextResponse.json({ escalations: [] });
  }
}

function generateFallback(
  issue: { title: string; location: { address: string; ward?: string }; aiAnalysis: { description: string; authority: string } },
  daysOpen: number,
  escalationAuthority: string
): string {
  const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  return `To,
${escalationAuthority},
Greater Hyderabad Municipal Corporation,
Hyderabad, Telangana.

Subject: URGENT ESCALATION — Unresolved Issue for ${daysOpen} Days

Respected Sir/Madam,

This is a formal escalation regarding "${issue.title}" at ${issue.location.address}${issue.location.ward ? ` (${issue.location.ward})` : ''}, which has remained unresolved for ${daysOpen} days despite being reported to ${issue.aiAnalysis.authority}.

AI Assessment: ${issue.aiAnalysis.description}

This issue poses an immediate risk to citizen safety. We demand resolution within 24 hours and request a formal response with an action timeline.

Date: ${today}

Regards,
CivicPulse AI Escalation System
Hyderabad Citizen Issue Platform`;
}
