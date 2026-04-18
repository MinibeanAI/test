
import React, { useRef, useState, useEffect, useCallback } from 'react';

interface Props {
  onCapture: (dataUrl: string, mimeType: string) => void;
}

export const CameraCapture: React.FC<Props> = ({ onCapture }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isFlashing, setIsFlashing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });
        if (!mounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setIsReady(true);
        }
      } catch {
        if (mounted) setError('Camera access denied. Please allow camera access and reload.');
      }
    };

    startCamera();
    return () => {
      mounted = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const captureFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);

    // Flash effect
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 250);

    // Stop camera
    streamRef.current?.getTracks().forEach((t) => t.stop());

    setTimeout(() => onCapture(dataUrl, 'image/jpeg'), 300);
  }, [onCapture]);

  const startCountdown = useCallback(() => {
    if (countdown !== null) return;
    let count = 3;
    setCountdown(count);
    const timer = setInterval(() => {
      count -= 1;
      if (count <= 0) {
        clearInterval(timer);
        setCountdown(null);
        captureFrame();
      } else {
        setCountdown(count);
      }
    }, 1000);
  }, [countdown, captureFrame]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-56 bg-slate-900 rounded-2xl border border-slate-700 text-center p-6">
        <div className="text-4xl mb-3">📷</div>
        <p className="text-red-400 text-sm mb-1">{error}</p>
        <p className="text-slate-600 text-xs">Check browser permissions and reload.</p>
      </div>
    );
  }

  return (
    <div className="relative rounded-2xl overflow-hidden bg-black">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full aspect-video object-cover"
      />
      <canvas ref={canvasRef} className="hidden" />

      {/* Loading overlay */}
      {!isReady && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 gap-3">
          <div className="w-8 h-8 border-2 border-lime-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-slate-400 text-sm">Starting camera…</span>
        </div>
      )}

      {/* Shutter flash */}
      {isFlashing && (
        <div className="absolute inset-0 bg-white camera-flash pointer-events-none" />
      )}

      {/* Countdown overlay */}
      {countdown !== null && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60">
          <div
            className="text-9xl font-black text-lime-400 leading-none"
            style={{ textShadow: '0 0 40px rgba(163,230,53,0.6)' }}
          >
            {countdown}
          </div>
          <p className="text-white font-semibold mt-3 text-base">Get ready to swing!</p>
        </div>
      )}

      {/* Court line overlay (decorative) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(163,230,53,0.04) 1px, transparent 1px)',
          backgroundSize: '100% 33.33%',
        }}
      />

      {/* Capture button */}
      {isReady && countdown === null && (
        <div className="absolute bottom-4 left-0 right-0 flex justify-center px-4">
          <button
            onClick={startCountdown}
            className="bg-lime-400 hover:bg-lime-300 text-slate-900 font-bold px-8 py-3 rounded-full shadow-lg transition-all active:scale-95 text-sm tracking-wide"
            style={{ boxShadow: '0 4px 24px rgba(163,230,53,0.35)' }}
          >
            🎾 Capture Swing (3s)
          </button>
        </div>
      )}
    </div>
  );
};
