import { NextRequest, NextResponse } from 'next/server';
import { addIssue } from '@/lib/store';
import { Issue } from '@/types';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const issue: Issue = {
      id: Date.now().toString(),
      title: body.title,
      description: body.description,
      category: body.aiAnalysis.category,
      severity: body.aiAnalysis.severity,
      status: 'reported',
      location: body.location,
      imageBase64: body.imageBase64,
      aiAnalysis: body.aiAnalysis,
      complaintDraft: body.complaintDraft,
      upvotes: 1,
      reportedBy: `citizen_${Math.floor(Math.random() * 9999)}`,
      reportedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await addIssue(issue);
    return NextResponse.json({ success: true, issue });
  } catch (error) {
    console.error('Submit error:', error);
    return NextResponse.json({ error: 'Submission failed' }, { status: 500 });
  }
}
