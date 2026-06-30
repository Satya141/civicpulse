'use client';
import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, MapPin, Zap, CheckCircle, AlertTriangle, Copy, Send, Mic, RefreshCw } from 'lucide-react';
import { AIAnalysis } from '@/types';

type Step = 'input' | 'analyzing' | 'result' | 'submitted';
type LocationStatus = 'detecting' | 'detected' | 'error';
type VoiceStatus = 'recording' | 'translating' | 'done';
type VoiceState = { target: 'title' | 'description'; status: VoiceStatus } | null;

interface DetectedLocation {
  address: string;
  lat: number;
  lng: number;
}

export default function ReportPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const rawTranscriptRef = useRef('');

  const [step, setStep] = useState<Step>('input');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [voiceState, setVoiceState] = useState<VoiceState>(null);
  const [interimText, setInterimText] = useState('');
  const [voiceLang, setVoiceLang] = useState('te-IN');
  const [detectedLocation, setDetectedLocation] = useState<DetectedLocation | null>(null);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('detecting');
  const [imageBase64, setImageBase64] = useState<string>('');
  const [imagePreview, setImagePreview] = useState<string>('');
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysis | null>(null);
  const [complaintDraft, setComplaintDraft] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const detectLocation = () => {
    if (!navigator.geolocation) { setLocationStatus('error'); return; }
    setLocationStatus('detecting');
    navigator.geolocation.getCurrentPosition(
      async ({ coords: { latitude, longitude } }) => {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=en`
          );
          const data = await res.json();
          const a = data.address || {};
          const parts = [a.road, a.suburb || a.neighbourhood, a.city || a.town || a.village, a.state].filter(Boolean);
          setDetectedLocation({ address: parts.length ? parts.join(', ') : data.display_name, lat: latitude, lng: longitude });
          setLocationStatus('detected');
        } catch {
          setDetectedLocation({ address: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`, lat: latitude, lng: longitude });
          setLocationStatus('detected');
        }
      },
      () => setLocationStatus('error'),
      { timeout: 10000, maximumAge: 60000 }
    );
  };

  useEffect(() => { detectLocation(); }, []);

  const translateAndSet = async (raw: string, target: 'title' | 'description') => {
    setVoiceState({ target, status: 'translating' });

    try {
      const res = await fetch('/api/translate-speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: raw, target, lang: voiceLang }),
      });
      const data = await res.json();
      const translated = data.english?.trim();

      if (translated) {
        if (target === 'title') {
          setTitle(translated);
        } else {
          setDescription((prev) => (prev ? prev + ' ' + translated : translated).trim());
        }
      } else {
        // Translation failed — fall back to raw voice text
        if (target === 'title') {
          setTitle(raw);
        } else {
          setDescription((prev) => (prev ? prev + ' ' + raw : raw).trim());
        }
        setError('Translation failed — showing original voice text. Check mic and try again.');
      }
    } catch {
      // Network/API error — show raw
      if (target === 'title') {
        setTitle(raw);
      } else {
        setDescription((prev) => (prev ? prev + ' ' + raw : raw).trim());
      }
      setError('Translation failed — showing original voice text.');
    }
    setVoiceState({ target, status: 'done' });
  };

  const toggleVoiceInput = (target: 'title' | 'description') => {
    console.log('[Voice] toggleVoiceInput called', { target, voiceState, voiceLang });

    // User clicked Stop — don't wait for onend, act immediately
    if (voiceState?.target === target && voiceState.status === 'recording') {
      const raw = rawTranscriptRef.current;
      console.log('[Voice] stopping recording, accumulated raw transcript:', JSON.stringify(raw));
      // Detach all handlers first so no stale callbacks fire after we act
      if (recognitionRef.current) {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onend    = null;
        recognitionRef.current.onerror  = null;
        try { recognitionRef.current.abort(); } catch {}
      }
      setInterimText('');
      if (raw) {
        translateAndSet(raw, target);
      } else {
        setVoiceState(null);
      }
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    console.log('[Voice] SpeechRecognition API check —',
      'SpeechRecognition:', !!(window as any).SpeechRecognition,
      'webkitSpeechRecognition:', !!(window as any).webkitSpeechRecognition,
      'SR available:', !!SR
    );
    if (!SR) {
      setError('Voice input requires Chrome or Edge browser.');
      return;
    }

    setError('');
    rawTranscriptRef.current = '';
    setVoiceState({ target, status: 'recording' });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recognition: any = new SR();
    recognition.lang = voiceLang;
    recognition.continuous = true;   // keep listening until user clicks Stop
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    console.log('[Voice] recognition configured — lang:', recognition.lang, 'continuous:', recognition.continuous, 'interimResults:', recognition.interimResults);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      console.log('[Voice] onresult fired — resultIndex:', event.resultIndex, 'total results:', event.results.length);
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t: string = event.results[i][0].transcript;
        const isFinal = event.results[i].isFinal;
        console.log('[Voice] result[' + i + ']:', JSON.stringify(t), 'isFinal:', isFinal, 'confidence:', event.results[i][0].confidence);
        if (isFinal) {
          rawTranscriptRef.current = rawTranscriptRef.current
            ? rawTranscriptRef.current + ' ' + t.trim()
            : t.trim();
        } else {
          interim += t;
        }
      }
      console.log('[Voice] rawTranscript so far:', JSON.stringify(rawTranscriptRef.current), 'interim:', JSON.stringify(interim));
      setInterimText(interim);
    };

    // onend fires after recognition.stop() — translate the full accumulated text
    recognition.onend = () => {
      console.log('[Voice] onend fired — rawTranscript:', JSON.stringify(rawTranscriptRef.current));
      setInterimText('');
      if (rawTranscriptRef.current) {
        translateAndSet(rawTranscriptRef.current, target);
      } else {
        setVoiceState(null);
      }
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onerror = (event: any) => {
      console.log('[Voice] onerror fired — error:', event.error, 'message:', (event as any).message ?? '(none)');
      // 'aborted' is fired when we call abort() ourselves — don't treat as an error
      if (event.error === 'aborted') {
        console.log('[Voice] onerror: aborted (expected — triggered by stop button), ignoring');
        return;
      }
      setVoiceState(null);
      if (event.error === 'not-allowed') {
        setError('Microphone permission denied — click the 🔒 in the address bar and allow mic.');
      } else if (event.error === 'no-speech') {
        setError('No speech detected. Please try again.');
      } else {
        setError('Mic error: ' + event.error);
      }
    };

    recognitionRef.current = recognition;
    console.log('[Voice] calling recognition.start() — lang:', recognition.lang);
    try {
      recognition.start();
      console.log('[Voice] recognition.start() returned without throwing — recognition is active');
    } catch (e: any) {
      console.log('[Voice] recognition.start() threw:', e?.message ?? String(e));
      setVoiceState(null);
      setError('Could not start mic: ' + (e?.message ?? String(e)));
    }
  };

  const micStatus = (target: 'title' | 'description'): VoiceStatus | 'idle' =>
    voiceState?.target === target ? voiceState.status : 'idle';

  const MicBtn = ({ target }: { target: 'title' | 'description' }) => {
    const s = micStatus(target);
    console.log('[Voice] MicBtn render —', { target, status: s, disabled: s === 'translating' });
    return (
      <button
        type="button"
        onClick={() => { console.log('[Voice] MicBtn onClick fired', { target, status: s }); toggleVoiceInput(target); }}
        disabled={s === 'translating'}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors border ${
          s === 'recording'   ? 'bg-red-500/20 text-red-400 border-red-500/30' :
          s === 'translating' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20 cursor-wait' :
          s === 'done'        ? 'bg-green-500/20 text-green-400 border-green-500/30' :
                                'bg-white/5 text-gray-400 border-white/10 hover:bg-white/10 hover:text-white'
        }`}
      >
        {s === 'recording'   && <><span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />Stop</>}
        {s === 'translating' && <><span className="w-3 h-3 border border-yellow-400 border-t-transparent rounded-full animate-spin" />Translating...</>}
        {s === 'done'        && <>✅ Done</>}
        {s === 'idle'        && <><Mic size={12} />Speak</>}
      </button>
    );
  };

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setImageBase64(result);
      setImagePreview(result);
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!description.trim()) { setError('Please describe the issue'); return; }
    setError('');
    setStep('analyzing');
    try {
      const location = detectedLocation || { address: 'Hyderabad, Telangana', lat: 17.385, lng: 78.4867 };
      const res = await fetch('/api/analyze-issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, imageBase64, location }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setAiAnalysis(data.aiAnalysis);
      setComplaintDraft(data.complaintDraft);
      setStep('result');
    } catch {
      setError('AI analysis failed. Please try again.');
      setStep('input');
    }
  };

  const handleSubmit = async () => {
    if (!aiAnalysis) return;
    const location = detectedLocation || { address: 'Hyderabad, Telangana', lat: 17.385, lng: 78.4867 };
    const res = await fetch('/api/submit-issue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title || description.slice(0, 60), description, location, imageBase64, aiAnalysis, complaintDraft }),
    });
    if (res.ok) setStep('submitted');
  };

  const copyDraft = () => {
    navigator.clipboard.writeText(complaintDraft);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const SEVERITY_COLORS: Record<string, string> = {
    critical: 'text-red-400 bg-red-500/10 border-red-500/30',
    high: 'text-orange-400 bg-orange-500/10 border-orange-500/30',
    medium: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30',
    low: 'text-green-400 bg-green-500/10 border-green-500/30',
  };

  if (step === 'submitted') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={40} className="text-green-400" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Issue Reported!</h1>
          <p className="text-gray-400 mb-6">Your issue has been submitted and will be tracked on the live map. The AI has auto-assigned it to the relevant authority.</p>
          <div className="flex gap-3 justify-center">
            <button onClick={() => router.push('/')} className="px-6 py-3 bg-green-500 hover:bg-green-400 text-black font-bold rounded-lg transition-colors">
              View on Map
            </button>
            <button
              onClick={() => { setStep('input'); setTitle(''); setDescription(''); setImageBase64(''); setImagePreview(''); setAiAnalysis(null); setVoiceState(null); }}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors"
            >
              Report Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white mb-1">Report a Civic Issue</h1>
        <p className="text-gray-400 text-sm">AI will instantly analyze, categorize, and route your report to the right authority.</p>
      </div>

      <div className="flex items-center gap-2 mb-8">
        {['Describe', 'AI Analysis', 'Confirm & Submit'].map((s, i) => {
          const stepIndex = ['input', 'analyzing', 'result'].indexOf(step);
          return (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${i <= stepIndex ? 'bg-green-500 text-black' : 'bg-white/10 text-gray-500'}`}>
                {i + 1}
              </div>
              <span className={`text-xs ${i <= stepIndex ? 'text-green-400' : 'text-gray-600'}`}>{s}</span>
              {i < 2 && <div className={`w-8 h-px ${i < stepIndex ? 'bg-green-500' : 'bg-white/10'}`} />}
            </div>
          );
        })}
      </div>

      {(step === 'input' || step === 'analyzing') && (
        <div className="space-y-5">

          {/* Compact language picker for voice recognition */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">Speak in:</span>
            {[
              { label: 'తె', code: 'te-IN', full: 'Telugu' },
              { label: 'हि', code: 'hi-IN', full: 'Hindi' },
              { label: 'اردو', code: 'ur-IN', full: 'Urdu' },
              { label: 'EN', code: 'en-IN', full: 'English' },
            ].map(l => (
              <button
                key={l.code}
                type="button"
                onClick={() => setVoiceLang(l.code)}
                title={l.full}
                className={`px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors ${
                  voiceLang === l.code
                    ? 'bg-green-500/20 text-green-400 border-green-500/40'
                    : 'bg-white/5 text-gray-500 border-white/10 hover:text-white hover:border-white/20'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-300">Issue Title</label>
              <MicBtn target="title" />
            </div>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Large pothole near Jubilee Hills flyover"
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-green-500/50 text-sm"
            />
            {voiceState?.target === 'title' && voiceState.status === 'recording' && (
              <p className="mt-1.5 px-1 text-xs text-gray-400 italic min-h-[16px]">
                {interimText || <span className="text-gray-600">Listening...</span>}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-300">Describe the Issue <span className="text-red-400">*</span></label>
              <MicBtn target="description" />
            </div>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Describe the civic issue in detail — what it is, how severe it looks, how long it's been there..."
              rows={4}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-green-500/50 text-sm resize-none"
            />
            {voiceState?.target === 'description' && voiceState.status === 'recording' && (
              <p className="mt-1.5 px-1 text-xs text-gray-400 italic min-h-[16px]">
                {interimText || <span className="text-gray-600">Listening...</span>}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              <MapPin size={14} className="inline mr-1" />Location
            </label>
            <div className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 flex items-center gap-3 min-h-[48px]">
              {locationStatus === 'detecting' && (
                <><div className="w-3.5 h-3.5 border border-gray-500 border-t-white rounded-full animate-spin shrink-0" /><span className="text-gray-400 text-sm">Detecting your location...</span></>
              )}
              {locationStatus === 'detected' && detectedLocation && (
                <><MapPin size={14} className="text-green-400 shrink-0" /><span className="text-white text-sm flex-1 leading-snug">{detectedLocation.address}</span><button type="button" onClick={detectLocation} className="shrink-0 text-gray-500 hover:text-white transition-colors" title="Re-detect"><RefreshCw size={13} /></button></>
              )}
              {locationStatus === 'error' && (
                <><MapPin size={14} className="text-gray-500 shrink-0" /><span className="text-gray-500 text-sm flex-1">Location unavailable — using Hyderabad, Telangana</span><button type="button" onClick={detectLocation} className="shrink-0 text-gray-500 hover:text-white transition-colors"><RefreshCw size={13} /></button></>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Upload Photo (Optional but recommended)</label>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleImage} className="hidden" />
            {imagePreview ? (
              <div className="relative">
                <img src={imagePreview} alt="Issue" className="w-full h-40 object-cover rounded-lg border border-white/10" />
                <button onClick={() => { setImageBase64(''); setImagePreview(''); }} className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded">Remove</button>
              </div>
            ) : (
              <button onClick={() => fileRef.current?.click()} className="w-full h-32 border-2 border-dashed border-white/10 rounded-lg flex flex-col items-center justify-center gap-2 hover:border-green-500/30 hover:bg-green-500/5 transition-colors">
                <Upload size={24} className="text-gray-500" />
                <span className="text-sm text-gray-500">Click to upload image</span>
                <span className="text-xs text-gray-600">Gemini Vision will analyze it for better accuracy</span>
              </button>
            )}
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            onClick={handleAnalyze}
            disabled={step === 'analyzing'}
            className="w-full py-3 bg-green-500 hover:bg-green-400 disabled:bg-green-500/50 text-black font-bold rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {step === 'analyzing' ? (
              <><div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />Gemini AI is analyzing...</>
            ) : (
              <><Zap size={16} />Analyze with Gemini AI</>
            )}
          </button>
        </div>
      )}

      {step === 'result' && aiAnalysis && (
        <div className="space-y-5">
          <div className="glass-card rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <Zap size={16} className="text-blue-400" />
              </div>
              <div>
                <h3 className="font-semibold text-white text-sm">Gemini AI Analysis</h3>
                <p className="text-xs text-gray-500">{Math.round(aiAnalysis.confidence * 100)}% confidence</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-white/5 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Category</p>
                <p className="text-sm font-medium text-white capitalize">{aiAnalysis.category.replace('_', ' ')}</p>
              </div>
              <div className="bg-white/5 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Severity</p>
                <span className={`text-sm font-bold px-2 py-0.5 rounded border capitalize ${SEVERITY_COLORS[aiAnalysis.severity]}`}>{aiAnalysis.severity}</span>
              </div>
              <div className="bg-white/5 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Assigned To</p>
                <p className="text-xs font-medium text-white">{aiAnalysis.authority}</p>
              </div>
              <div className="bg-white/5 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Est. Resolution</p>
                <p className="text-sm font-medium text-white">{aiAnalysis.estimatedResolutionDays} days</p>
              </div>
            </div>
            <div className="bg-white/5 rounded-lg p-3 mb-3">
              <p className="text-xs text-gray-500 mb-1">AI Assessment</p>
              <p className="text-sm text-gray-300">{aiAnalysis.description}</p>
            </div>
            <div className="bg-white/5 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">Recommended Action</p>
              <p className="text-sm text-gray-300">{aiAnalysis.suggestedAction}</p>
            </div>
            <div className="flex gap-2 mt-3 flex-wrap">
              {aiAnalysis.tags.map(tag => (
                <span key={tag} className="text-xs bg-white/5 text-gray-400 px-2 py-1 rounded-full border border-white/10">#{tag}</span>
              ))}
            </div>
          </div>

          <div className="glass-card rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-white text-sm flex items-center gap-2">
                <AlertTriangle size={14} className="text-yellow-400" />
                Auto-Generated Complaint Letter
              </h3>
              <button onClick={copyDraft} className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white px-2 py-1 rounded bg-white/5 hover:bg-white/10 transition-colors">
                <Copy size={12} />
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <pre className="text-xs text-gray-400 whitespace-pre-wrap font-mono bg-black/30 rounded-lg p-4 max-h-48 overflow-y-auto leading-relaxed">{complaintDraft}</pre>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setStep('input')} className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white rounded-lg transition-colors text-sm">← Edit</button>
            <button onClick={handleSubmit} className="flex-2 py-3 px-8 bg-green-500 hover:bg-green-400 text-black font-bold rounded-lg transition-colors flex items-center justify-center gap-2 text-sm">
              <Send size={15} />Submit to CivicPulse
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
