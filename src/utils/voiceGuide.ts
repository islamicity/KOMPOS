import type { LanguageCode } from '../types/kompos';

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(
  text: string,
  lang: LanguageCode = 'id',
  onEnd?: () => void
): boolean {
  if (!isSpeechSupported() || !text.trim()) {
    return false;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang === 'en' ? 'en-US' : 'id-ID';
  utterance.rate = 0.95;
  utterance.pitch = 1.0;

  const voices = window.speechSynthesis.getVoices();
  const preferredPrefix = lang === 'en' ? 'en' : 'id';
  const match = voices.find((v) => v.lang.toLowerCase().startsWith(preferredPrefix));
  if (match) {
    utterance.voice = match;
  }

  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }

  window.speechSynthesis.speak(utterance);
  return true;
}
