import {useState, type FormEvent} from 'react';
import {Mic, MicOff, Send, Volume2} from 'lucide-react';
import {I18N} from '../i18n/translations';
import type {LanguageCode} from '../types/sevavaani';

interface VoiceStageProps {
  lang: LanguageCode;
  isListening: boolean;
  audioLevel: number;
  transcript: string;
  assistantReply: string;
  micNote: string | null;
  onToggleVoice: () => void;
  onSubmitQuery: (query: string) => void;
  onReplayReply: () => void;
}

export function VoiceStage({
  lang,
  isListening,
  audioLevel,
  transcript,
  assistantReply,
  micNote,
  onToggleVoice,
  onSubmitQuery,
  onReplayReply,
}: VoiceStageProps) {
  const t = I18N[lang];
  const [manualInput, setManualInput] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = manualInput.trim();
    if (!cleaned) return;
    onSubmitQuery(cleaned);
    setManualInput('');
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
      <div className="flex flex-col items-center text-center">
        <button
          type="button"
          onClick={onToggleVoice}
          aria-pressed={isListening}
          aria-label={isListening ? 'Stop listening' : 'Tap microphone to speak'}
          className={`w-24 h-24 rounded-full flex items-center justify-center text-white transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 ${
            isListening
              ? 'bg-red-600 ring-8 ring-red-100'
              : 'bg-teal-700 hover:bg-teal-800 ring-8 ring-teal-50'
          }`}
        >
          {isListening ? (
            <MicOff className="w-9 h-9" aria-hidden="true" />
          ) : (
            <Mic className="w-9 h-9" aria-hidden="true" />
          )}
        </button>

        <div
          className="w-56 h-2 bg-slate-200 rounded-full overflow-hidden mt-4"
          aria-hidden="true"
        >
          <div
            className="h-full bg-teal-600 transition-[width] duration-75"
            style={{width: `${audioLevel}%`}}
          />
        </div>

        <p className="mt-3 text-base font-bold text-slate-900">
          {isListening ? 'Listening now — speak clearly...' : t.micStatus}
        </p>

        {micNote && (
          <p className="mt-1 text-xs font-semibold text-amber-800">{micNote}</p>
        )}

        {transcript && (
          <p className="mt-1.5 text-sm font-semibold text-teal-800">
            “{transcript}”
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-5 flex gap-2">
        <input
          type="text"
          value={manualInput}
          onChange={(e) => setManualInput(e.target.value)}
          placeholder="Type a question (e.g., Which tablet after breakfast?)"
          aria-label="Ask SevaVaani by text"
          className="flex-1 min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm sm:text-base focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
        />
        <button
          type="submit"
          className="min-h-[46px] px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>Ask</span>
        </button>
      </form>

      <div className="mt-4 flex flex-wrap gap-2">
        {t.prompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onSubmitQuery(prompt)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold text-left transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="mt-5 rounded-xl bg-teal-50/70 border border-teal-200 p-4">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-xs font-bold text-teal-900">{t.lblAssistant}</span>
          <button
            type="button"
            onClick={onReplayReply}
            className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-bold text-teal-800 hover:bg-teal-100 inline-flex items-center gap-1"
          >
            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Replay</span>
          </button>
        </div>
        <p className="text-base font-semibold text-slate-900 leading-relaxed">
          {assistantReply}
        </p>
      </div>
    </section>
  );
}
