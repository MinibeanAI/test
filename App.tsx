
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { CameraCapture } from './components/CameraCapture';
import { FeedbackPanel } from './components/FeedbackPanel';
import { analyzeTennisSwing } from './services/geminiService';
import { speak, stop as stopSpeaking } from './services/speechService';
import { AppPhase, CapturedFrame } from './types';

const App: React.FC = () => {
  const [phase, setPhase] = useState<AppPhase>('landing');
  const [capturedFrame, setCapturedFrame] = useState<CapturedFrame | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  const startAnalysis = useCallback(async (frame: CapturedFrame) => {
    setCapturedFrame(frame);
    setFeedbackText('');
    setError(null);
    setIsStreaming(true);
    setPhase('analyzing');

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    let fullText = '';
    try {
      await analyzeTennisSwing(
        frame.dataUrl,
        frame.mimeType,
        (chunk) => {
          fullText += chunk;
          setFeedbackText(fullText);
        },
        controller.signal
      );

      if (controller.signal.aborted) return;

      setIsStreaming(false);
      setPhase('complete');

      // Auto-play TTS after a brief moment to let the user read the opening lines
      setTimeout(() => {
        if (!controller.signal.aborted) {
          speak(fullText, (speaking) => setIsSpeaking(speaking));
        }
      }, 800);
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      setIsStreaming(false);
      setError(e?.message ?? 'Analysis failed. Please try again.');
      setPhase('camera');
    }
  }, []);

  const handleCapture = useCallback(
    (dataUrl: string, mimeType: string) => {
      startAnalysis({ dataUrl, mimeType });
    },
    [startAnalysis]
  );

  const handleNewSwing = useCallback(() => {
    abortRef.current?.abort();
    stopSpeaking();
    setIsSpeaking(false);
    setCapturedFrame(null);
    setFeedbackText('');
    setIsStreaming(false);
    setError(null);
    setPhase('camera');
  }, []);

  const handleReplay = useCallback(() => {
    if (feedbackText) {
      speak(feedbackText, (speaking) => setIsSpeaking(speaking));
    }
  }, [feedbackText]);

  const handleStopAudio = useCallback(() => {
    stopSpeaking();
    setIsSpeaking(false);
  }, []);

  const handleExit = useCallback(() => {
    abortRef.current?.abort();
    stopSpeaking();
    setIsSpeaking(false);
    setPhase('landing');
    setCapturedFrame(null);
    setFeedbackText('');
    setIsStreaming(false);
    setError(null);
  }, []);

  // ── Landing ──────────────────────────────────────────────────────────────
  if (phase === 'landing') {
    return (
      <div className="min-h-screen bg-[#050e1a] flex flex-col items-center justify-center px-6 text-center relative overflow-hidden">
        {/* Court grid */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(rgba(163,230,53,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(163,230,53,0.04) 1px, transparent 1px)',
            backgroundSize: '80px 80px',
          }}
        />
        {/* Radial glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 70% 55% at 50% 65%, rgba(163,230,53,0.07) 0%, transparent 70%)',
          }}
        />

        <div className="relative z-10 max-w-sm w-full">
          <div className="text-8xl mb-6 leading-none select-none">🎾</div>

          <h1 className="text-4xl font-black text-white mb-2 leading-tight tracking-tight">
            AI Tennis
            <br />
            <span className="text-lime-400">Coach</span>
          </h1>

          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-full bg-lime-400 flex items-center justify-center text-slate-900 font-black text-xs">
              A
            </div>
            <span className="text-slate-400 text-sm font-medium">Meet Coach Alex</span>
          </div>

          <p className="text-slate-500 text-sm leading-relaxed mb-10">
            Capture your swing and get instant professional analysis with motivating voice feedback — like having a pro coach right on the court with you.
          </p>

          <button
            onClick={() => setPhase('camera')}
            className="w-full bg-lime-400 hover:bg-lime-300 text-slate-900 font-black py-4 rounded-2xl text-lg transition-all active:scale-95"
            style={{ boxShadow: '0 0 40px rgba(163,230,53,0.28)' }}
          >
            Start Training →
          </button>

          <div className="mt-8 grid grid-cols-3 gap-3">
            {[
              { icon: '📸', label: 'Capture Swing' },
              { icon: '🤖', label: 'AI Analysis' },
              { icon: '🗣️', label: 'Voice Coaching' },
            ].map(({ icon, label }) => (
              <div key={label} className="bg-white/5 rounded-xl p-3 text-center">
                <div className="text-xl mb-1">{icon}</div>
                <div className="text-slate-500 text-xs">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── Active coaching screens ───────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#050e1a] text-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#050e1a]/90 backdrop-blur-md border-b border-white/5 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg select-none">🎾</span>
          <span className="font-bold tracking-tight text-sm">AI Tennis Coach</span>
        </div>
        <button
          onClick={handleExit}
          className="text-slate-500 hover:text-slate-300 text-sm px-3 py-1.5 rounded-lg hover:bg-white/5 transition-colors"
        >
          Exit
        </button>
      </header>

      <main className="max-w-xl mx-auto px-4 pb-10 pt-4 space-y-4">
        {/* Live camera */}
        {phase === 'camera' && (
          <>
            <p className="text-slate-500 text-xs text-center">
              Position your device to capture your full swing, then press the button
            </p>
            <CameraCapture onCapture={handleCapture} />
          </>
        )}

        {/* Captured frame + optional overlay */}
        {(phase === 'analyzing' || phase === 'complete') && capturedFrame && (
          <div className="relative rounded-2xl overflow-hidden bg-black aspect-video">
            <img
              src={capturedFrame.dataUrl}
              alt="Captured swing"
              className="w-full h-full object-cover"
            />
            {phase === 'analyzing' && (
              <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-3">
                <div className="w-10 h-10 border-4 border-lime-400 border-t-transparent rounded-full animate-spin" />
                <p className="text-lime-400 font-semibold text-sm animate-pulse">
                  Coach Alex is analyzing…
                </p>
              </div>
            )}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-950/50 border border-red-500/30 rounded-xl p-4">
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}

        {/* Feedback panel */}
        {(phase === 'analyzing' || phase === 'complete') && (
          <FeedbackPanel
            text={feedbackText}
            isStreaming={isStreaming}
            isSpeaking={isSpeaking}
            onReplay={handleReplay}
            onStop={handleStopAudio}
          />
        )}

        {/* Actions — analysis complete */}
        {phase === 'complete' && (
          <div className="flex gap-3 pt-1">
            <button
              onClick={handleNewSwing}
              className="flex-1 bg-lime-400 hover:bg-lime-300 text-slate-900 font-bold py-3.5 rounded-xl text-sm transition-all active:scale-95"
              style={{ boxShadow: '0 4px 20px rgba(163,230,53,0.2)' }}
            >
              🎾 New Swing
            </button>
            {isSpeaking ? (
              <button
                onClick={handleStopAudio}
                className="px-5 py-3.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-medium transition-all active:scale-95"
              >
                ⏹ Stop
              </button>
            ) : (
              <button
                onClick={handleReplay}
                className="px-5 py-3.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm font-medium transition-all active:scale-95"
              >
                🔊 Replay
              </button>
            )}
          </div>
        )}

        {/* Cancel while analyzing */}
        {phase === 'analyzing' && (
          <button
            onClick={handleNewSwing}
            className="w-full py-2.5 text-slate-600 hover:text-slate-400 text-sm transition-colors"
          >
            Cancel &amp; Retake
          </button>
        )}
      </main>
    </div>
  );
};

export default App;
