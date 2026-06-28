import { NextRequest, NextResponse } from 'next/server';

const LANG_MAP: Record<string, string> = {
  'te-IN': 'te',
  'hi-IN': 'hi',
  'ur-IN': 'ur',
  'en-IN': 'en',
};

export async function POST(req: NextRequest) {
  try {
    const { transcript, target, lang } = await req.json();
    if (!transcript?.trim()) return NextResponse.json({ english: transcript });

    const src = LANG_MAP[lang] ?? 'te';

    // Already English — return as-is
    if (src === 'en') return NextResponse.json({ english: transcript });

    // MyMemory free translation API — no key required
    const email = process.env.MYMEMORY_EMAIL ?? '';
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(transcript)}&langpair=${src}|en${email ? `&de=${encodeURIComponent(email)}` : ''}`;

    const res = await fetch(url, { next: { revalidate: 0 } });
    const data = await res.json();

    const translated: string | undefined = data?.responseData?.translatedText?.trim();
    if (!translated || data?.responseStatus !== 200) {
      return NextResponse.json({ english: null });
    }

    // For title: keep it concise (first sentence, max ~60 chars)
    const cleaned = target === 'title'
      ? translated.split(/[.!?]/)[0].trim().slice(0, 80)
      : translated;

    return NextResponse.json({ english: cleaned });
  } catch (err) {
    console.error('translate-speech error:', err);
    return NextResponse.json({ english: null }, { status: 500 });
  }
}
