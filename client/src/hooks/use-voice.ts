import { useState, useRef, useCallback, useEffect } from "react";

const LANG_MAP: Record<string, string> = {
  en: "en-IN",
  hi: "hi-IN",
  mr: "mr-IN",
};

interface UseVoiceOptions {
  language: string;
  onTranscript: (text: string) => void;
}

interface UseVoiceReturn {
  isListening: boolean;
  isSpeaking: boolean;
  isMuted: boolean;
  sttSupported: boolean;
  ttsSupported: boolean;
  sttError: string | null;
  startListening: () => void;
  stopListening: () => void;
  speak: (text: string) => void;
  pauseSpeaking: () => void;
  resumeSpeaking: () => void;
  stopSpeaking: () => void;
  replayLast: () => void;
  toggleMute: () => void;
}

function stripMarkdown(text: string): string {
  return text
    .replace(/#{1,6}\s?/g, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/_(.+?)_/g, "$1")
    .replace(/~~(.+?)~~/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/\[(.+?)\]\(.+?\)/g, "$1")
    .replace(/!\[.*?\]\(.+?\)/g, "")
    .replace(/^[-*+]\s/gm, "")
    .replace(/^\d+\.\s/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/---+/g, "")
    .replace(/•/g, "")
    .trim();
}

function findVoiceForLang(lang: string): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  const bcp = LANG_MAP[lang] || "en-IN";
  const langPrefix = bcp.split("-")[0];

  let match = voices.find((v) => v.lang === bcp);
  if (!match) match = voices.find((v) => v.lang.startsWith(langPrefix));
  if (!match && lang === "mr") {
    match = voices.find((v) => v.lang.startsWith("hi"));
  }
  if (!match) match = voices.find((v) => v.lang.startsWith("en"));
  return match || null;
}

export function useVoice({ language, onTranscript }: UseVoiceOptions): UseVoiceReturn {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [sttError, setSttError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const lastTextRef = useRef<string>("");
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  const SpeechRecognition =
    typeof window !== "undefined"
      ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      : null;

  const sttSupported = !!SpeechRecognition;
  const ttsSupported = typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => {
    if (ttsSupported) {
      window.speechSynthesis.getVoices();
      const handler = () => window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener("voiceschanged", handler);
      return () => window.speechSynthesis.removeEventListener("voiceschanged", handler);
    }
  }, [ttsSupported]);

  const startListening = useCallback(() => {
    if (!sttSupported) {
      setSttError("voice.notSupported");
      return;
    }
    setSttError(null);

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = LANG_MAP[language] || "en-IN";
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript && transcript.trim()) {
          onTranscriptRef.current(transcript.trim());
        }
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        if (event.error === "not-allowed") {
          setSttError("voice.micDenied");
        } else if (event.error === "no-speech") {
          setSttError("voice.noSpeech");
        } else {
          setSttError("voice.sttError");
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognition.start();
      recognitionRef.current = recognition;
      setIsListening(true);
    } catch {
      setSttError("voice.sttError");
      setIsListening(false);
    }
  }, [language, sttSupported]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (!ttsSupported || isMuted) return;
      window.speechSynthesis.cancel();

      const clean = stripMarkdown(text);
      lastTextRef.current = clean;

      const utterance = new SpeechSynthesisUtterance(clean);
      const voice = findVoiceForLang(language);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = LANG_MAP[language] || "en-IN";
      }
      utterance.rate = 1;
      utterance.pitch = 1;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [language, ttsSupported, isMuted]
  );

  const pauseSpeaking = useCallback(() => {
    if (ttsSupported) window.speechSynthesis.pause();
  }, [ttsSupported]);

  const resumeSpeaking = useCallback(() => {
    if (ttsSupported) window.speechSynthesis.resume();
  }, [ttsSupported]);

  const stopSpeaking = useCallback(() => {
    if (ttsSupported) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [ttsSupported]);

  const replayLast = useCallback(() => {
    if (lastTextRef.current) {
      speak(lastTextRef.current);
    }
  }, [speak]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      if (!prev) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
      }
      return !prev;
    });
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
      if (ttsSupported) window.speechSynthesis.cancel();
    };
  }, [ttsSupported]);

  return {
    isListening,
    isSpeaking,
    isMuted,
    sttSupported,
    ttsSupported,
    sttError,
    startListening,
    stopListening,
    speak,
    pauseSpeaking,
    resumeSpeaking,
    stopSpeaking,
    replayLast,
    toggleMute,
  };
}
