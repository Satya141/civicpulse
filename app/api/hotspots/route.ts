import { NextResponse } from 'next/server';
import { getHotspotZones } from '@/lib/store';

export async function GET() {
  try {
    const hotspots = getHotspotZones();
    return NextResponse.json({ hotspots });
  } catch (error) {
    console.error('Hotspot error:', error);
    return NextResponse.json({ hotspots: [] });
  }
}
