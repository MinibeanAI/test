
import React, { useEffect, useRef } from 'react';

interface Props {
  text: string;
  isStreaming: boolean;
  isSpeaking: boolean;
  onReplay?: () => void;
  onStop?: () => void;
}

const WAVE_HEIGHTS = [3, 5, 7, 9, 6, 10, 7, 5, 3];

export const FeedbackPanel: React.FC<Props> = ({
  text,
  isStreaming,
  isSpeaking,
  onReplay,
  onStop,
}) => {
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (textRef.current) {
      textRef.current.scrollTop = textRef.current.scrollHeight;
    }
  }, [text]);

  const paragraphs = text
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
      {/* Coach header */}
      <div className="px-4 py-3 border-b border-slate-800 flex items-center gap-3">
        <div className="relative shrink-0">
          <div className="w-10 h-10 rounded-full bg-lime-400 flex items-center justify-center">
            <span className="text-slate-900 font-black text-base leading-none">A</span>
          </div>
          {(isStreaming || isSpeaking) && (
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border-2 border-slate-900" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-white font-bold text-sm leading-tight">Coach Alex</p>
          <p className="text-slate-500 text-xs mt-0.5">
            {isStreaming
              ? 'Analyzing your swing…'
              : isSpeaking
              ? 'Speaking…'
              : 'AI Tennis Coach'}
          </p>
        </div>

        {/* Audio waveform */}
        {isSpeaking && (
          <div className="flex items-center gap-px h-6 shrink-0">
            {WAVE_HEIGHTS.map((h, i) => (
              <div
                key={i}
                className="w-1 rounded-full bg-lime-400 animate-wave"
                style={{
                  height: `${h * 2.5}px`,
                  animationDelay: `${i * 0.07}s`,
                  animationDuration: `${0.45 + i * 0.06}s`,
                }}
              />
            ))}
          </div>
        )}

        {/* Audio controls */}
        {!isStreaming && text && (
          <div className="shrink-0">
            {isSpeaking ? (
              <button
                onClick={onStop}
                className="w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600 transition-colors flex items-center justify-center text-sm"
                title="Stop audio"
              >
                ⏹
              </button>
            ) : (
              <button
                onClick={onReplay}
                className="w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600 transition-colors flex items-center justify-center text-sm"
                title="Replay audio"
              >
                🔊
              </button>
            )}
          </div>
        )}
      </div>

      {/* Feedback text */}
      <div className="p-4">
        {!text && isStreaming && (
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <div className="flex gap-1">
              {[0, 150, 300].map((delay) => (
                <div
                  key={delay}
                  className="w-2 h-2 rounded-full bg-lime-400 animate-bounce"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </div>
            <span>Coach Alex is watching…</span>
          </div>
        )}

        <div
          ref={textRef}
          className="text-slate-200 text-sm leading-relaxed max-h-52 overflow-y-auto space-y-3"
        >
          {paragraphs.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
          {/* Streaming cursor on last paragraph's inline */}
          {isStreaming && text && (
            <span className="inline-block w-1.5 h-4 bg-lime-400 animate-pulse align-bottom ml-0.5" />
          )}
        </div>
      </div>
    </div>
  );
};
