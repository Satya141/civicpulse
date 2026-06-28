import { NextRequest, NextResponse } from 'next/server';
import { getIssues, getStats, upvoteIssue } from '@/lib/store';

export async function GET() {
  const issues = getIssues();
  const stats = getStats();
  return NextResponse.json({ issues, stats });
}

export async function PATCH(req: NextRequest) {
  const { id } = await req.json();
  const updated = upvoteIssue(id);
  if (!updated) return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
  return NextResponse.json({ issue: updated });
}
