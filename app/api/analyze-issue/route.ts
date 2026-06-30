import { NextRequest, NextResponse } from 'next/server';
import { analyzeIssueWithGemini, analyzeIssueWithKeywords, generateComplaintDraft } from '@/lib/gemini';

export async function POST(req: NextRequest) {
  const { description, imageBase64, location, title, language } = await req.json();

  if (!description) {
    return NextResponse.json({ error: 'Description is required' }, { status: 400 });
  }

  let aiAnalysis;
  try {
    aiAnalysis = await analyzeIssueWithGemini(description, imageBase64, language);
  } catch (error) {
    console.error('[analyze-issue] Gemini failed, using keyword fallback:', error);
    aiAnalysis = analyzeIssueWithKeywords(description);
  }

  const complaintDraft = generateComplaintDraft({
    title: title || description.slice(0, 50),
    description,
    location: location || { address: 'Hyderabad, Telangana' },
    aiAnalysis,
  });

  return NextResponse.json({ aiAnalysis, complaintDraft });
}