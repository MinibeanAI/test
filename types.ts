
export interface CapturedFrame {
  dataUrl: string;
  mimeType: string;
}

export type AppPhase = 'landing' | 'camera' | 'analyzing' | 'complete';
