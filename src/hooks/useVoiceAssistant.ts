import {useCallback, useEffect, useRef, useState} from 'react';
import {I18N} from '../i18n/translations';
import type {LanguageCode} from '../types/sevavaani';

export type MicPermissionState = 'checking' | 'granted' | 'denied' | 'prompt' | 'unsupported';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: {error: string}) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface WindowWithSpeech extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitAudioContext?: typeof AudioContext;
}

export function useVoiceAssistant(lang: LanguageCode) {
  const [micState, setMicState] = useState<MicPermissionState>('checking');
  const [isListening, setIsListening] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [assistantReply, setAssistantReply] = useState(I18N[lang].defaultReply);
  const [micNote, setMicNote] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopMeter = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setAudioLevel(0);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  const startMeter = useCallback(
    (stream: MediaStream) => {
      stopMeter();
      streamRef.current = stream;
      const win = window as WindowWithSpeech;
      const AudioCtx = window.AudioContext || win.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) sum += data[i];
        const avg = sum / data.length;
        setAudioLevel(Math.min(100, Math.round(avg * 2.2)));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    },
    [stopMeter],
  );

  const speakText = useCallback(
    (text: string) => {
      setAssistantReply(text);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = I18N[lang].code;
        utterance.rate = 0.92;
        window.speechSynthesis.speak(utterance);
      }
    },
    [lang],
  );

  useEffect(() => {
    let active = true;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicState('unsupported');
      return;
    }
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({name: 'microphone' as PermissionName})
        .then((res) => {
          if (!active) return;
          setMicState(res.state as MicPermissionState);
          res.onchange = () => {
            if (active) setMicState(res.state as MicPermissionState);
          };
        })
        .catch(() => {
          if (active) setMicState('prompt');
        });
    } else {
      setMicState('prompt');
    }
    return () => {
      active = false;
      stopMeter();
      recognitionRef.current?.stop();
    };
  }, [stopMeter]);

  const requestMicAccess = useCallback(
    async (onBlocked?: () => void): Promise<boolean> => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMicState('unsupported');
        onBlocked?.();
        return false;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({audio: true});
        setMicState('granted');
        setMicNote(null);
        startMeter(stream);
        speakText('Microphone connected successfully. You can now speak in your language.');
        setTimeout(() => stopMeter(), 3500);
        return true;
      } catch (err) {
        setMicState('denied');
        const errName = err instanceof Error ? err.name : 'Blocked';
        setMicNote(`Microphone access blocked (${errName}).`);
        onBlocked?.();
        return false;
      }
    },
    [speakText, startMeter, stopMeter],
  );

  const dictateIntoField = useCallback(
    async (
      onResult: (spoken: string) => void,
      options?: {isEmail?: boolean; onBlocked?: () => void},
    ) => {
      const win = window as WindowWithSpeech;
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (!SpeechRec) {
        setMicNote('Speech recognition requires Chrome or Edge. Please type your detail.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({audio: true});
        setMicState('granted');
        stream.getTracks().forEach((t) => t.stop());
      } catch {
        setMicState('denied');
        options?.onBlocked?.();
        return;
      }

      const rec = new SpeechRec();
      rec.lang = I18N[lang].code;
      rec.interimResults = false;
      rec.continuous = false;
      rec.onresult = (e) => {
        let spoken = e.results[0]?.[0]?.transcript || '';
        if (options?.isEmail) {
          spoken = spoken
            .toLowerCase()
            .replace(/\s+at\s+/g, '@')
            .replace(/\s+dot\s+/g, '.')
            .replace(/\s+/g, '');
        }
        onResult(spoken.trim());
      };
      rec.start();
    },
    [lang],
  );

  const toggleVoice = useCallback(
    async (onFinalQuery: (spoken: string) => void, onBlocked?: () => void) => {
      if (isListening && recognitionRef.current) {
        recognitionRef.current.stop();
        return;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setMicNote('Microphone not supported in this browser — type your question below.');
        onBlocked?.();
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({audio: true});
        setMicState('granted');
        setMicNote(null);
        startMeter(stream);
      } catch (err) {
        setMicState('denied');
        const errName = err instanceof Error ? err.name : 'Blocked';
        setMicNote(`Microphone blocked (${errName}). Open Fix Blocked Mic for steps.`);
        onBlocked?.();
        return;
      }

      const win = window as WindowWithSpeech;
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (!SpeechRec) {
        setMicNote('Mic audio active, but this browser lacks Speech-to-Text. Use Chrome/Edge or type below.');
        setTimeout(() => stopMeter(), 3500);
        return;
      }

      const rec = new SpeechRec();
      recognitionRef.current = rec;
      rec.lang = I18N[lang].code;
      rec.interimResults = true;
      rec.continuous = false;

      setIsListening(true);
      setTranscript('');
      setMicNote('Listening now — speak clearly into your microphone.');

      let finalSpoken = '';
      rec.onresult = (e) => {
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i += 1) {
          const text = e.results[i][0].transcript;
          if (e.results[i].isFinal) {
            finalSpoken += text;
          } else {
            interim += text;
          }
        }
        setTranscript(finalSpoken || interim);
      };

      rec.onerror = (e) => {
        setMicNote(`Speech error (${e.error}). Try speaking again or type below.`);
      };

      rec.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
        stopMeter();
        setMicNote(null);
        const trimmed = finalSpoken.trim();
        if (trimmed) {
          setTranscript(trimmed);
          onFinalQuery(trimmed);
        }
      };

      rec.start();
    },
    [isListening, lang, startMeter, stopMeter],
  );

  return {
    micState,
    isListening,
    audioLevel,
    transcript,
    setTranscript,
    assistantReply,
    setAssistantReply,
    micNote,
    speakText,
    requestMicAccess,
    dictateIntoField,
    toggleVoice,
  };
}
