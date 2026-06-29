import { useState, useEffect, useRef, useCallback } from "react";

export function useTextToSpeech() {
  const speakingRef = useRef(false);
  const [speaking, setSpeaking] = useState(false);
  const voicesRef = useRef([]);

  useEffect(() => {
    if (!window.speechSynthesis) return;
    const load = () => { voicesRef.current = window.speechSynthesis.getVoices(); };
    load();
    window.speechSynthesis.onvoiceschanged = load;
  }, []);

  const speak = useCallback((text, targetLangCode) => {
    if (!("speechSynthesis" in window) || !text) return;

    if (speakingRef.current) {
      window.speechSynthesis.cancel();
      speakingRef.current = false;
      setSpeaking(false);
      return;
    }

    let voices = voicesRef.current;
    if (voices.length === 0) voices = window.speechSynthesis.getVoices();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.volume = 1;
    utterance.rate = 1;
    utterance.pitch = 1;

    const match = voices.find(
      (v) =>
        v.lang.includes(targetLangCode) ||
        v.lang.includes(targetLangCode.split("-")[0])
    );
    if (match) {
      utterance.voice = match;
      utterance.lang = targetLangCode;
    } else if (voices.length > 0) {
      utterance.voice = voices.find((v) => v.lang.startsWith("en")) || voices[0];
    }

    speakingRef.current = true;
    setSpeaking(true);

    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => { speakingRef.current = false; setSpeaking(false); };
    utterance.onerror = () => { speakingRef.current = false; setSpeaking(false); };

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      speakingRef.current = false;
      setSpeaking(false);
    }
  }, []);

  return { speak, speaking };
}
