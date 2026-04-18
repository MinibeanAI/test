
const loadVoices = (): Promise<SpeechSynthesisVoice[]> => {
  return new Promise((resolve) => {
    const initial = window.speechSynthesis.getVoices();
    if (initial.length > 0) return resolve(initial);
    const handler = () => resolve(window.speechSynthesis.getVoices());
    window.speechSynthesis.addEventListener('voiceschanged', handler, { once: true });
    // Fallback if event never fires
    setTimeout(() => {
      window.speechSynthesis.removeEventListener('voiceschanged', handler);
      resolve(window.speechSynthesis.getVoices());
    }, 2000);
  });
};

export const speak = async (
  text: string,
  onStatusChange?: (speaking: boolean) => void
): Promise<void> => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onStatusChange?.(false);
    return;
  }

  window.speechSynthesis.cancel();

  const voices = await loadVoices();
  const voice =
    voices.find((v) => /en[-_](US|GB|AU)/i.test(v.lang) && /(Neural|Natural|Google)/i.test(v.name)) ||
    voices.find((v) => v.lang.startsWith('en') && !v.localService) ||
    voices.find((v) => v.lang.startsWith('en')) ||
    voices[0] ||
    null;

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.05;
  utterance.pitch = 1.05;
  utterance.volume = 1.0;
  if (voice) utterance.voice = voice;

  utterance.onstart = () => onStatusChange?.(true);
  utterance.onend = () => onStatusChange?.(false);
  utterance.onerror = () => onStatusChange?.(false);

  window.speechSynthesis.speak(utterance);
};

export const stop = (): void => {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
};
