import { NextRequest, NextResponse } from 'next/server';
import { analyzeIssueWithGemini, generateComplaintDraft } from '@/lib/gemini';

export async function POST(req: NextRequest) {
  try {
    const { description, imageBase64, location, title, language } = await req.json();

    if (!description) {
      return NextResponse.json({ error: 'Description is required' }, { status: 400 });
    }

    const aiAnalysis = await analyzeIssueWithGemini(description, imageBase64, language);
    const complaintDraft = generateComplaintDraft({
      title: title || description.slice(0, 50),
      description,
      location: location || { address: 'Hyderabad, Telangana' },
      aiAnalysis,
    });

    return NextResponse.json({ aiAnalysis, complaintDraft });
  } catch (error) {
    console.error('Analyze error:', error);
    return NextResponse.json({ error: 'Analysis failed. Please try again.' }, { status: 500 });
  }
}