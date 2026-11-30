import {AlertCircle, Mic, PhoneCall, ShieldAlert, ZoomIn, ZoomOut} from 'lucide-react';
import {LANGUAGE_OPTIONS} from '../i18n/translations';
import type {MicPermissionState} from '../hooks/useVoiceAssistant';
import type {LanguageCode} from '../types/sevavaani';

interface TopBarProps {
  lang: LanguageCode;
  onSelectLang: (lang: LanguageCode) => void;
  zoom: number;
  onChangeZoom: (delta: number) => void;
  micState: MicPermissionState;
  onRequestMic: () => void;
  onOpenMicHelp: () => void;
  onOpenEmergencyId: () => void;
}

export function TopBar({
  lang,
  onSelectLang,
  zoom,
  onChangeZoom,
  micState,
  onRequestMic,
  onOpenMicHelp,
  onOpenEmergencyId,
}: TopBarProps) {
  const micLabel =
    micState === 'granted'
      ? 'Mic connected'
      : micState === 'denied'
        ? 'Mic blocked by browser'
        : micState === 'unsupported'
          ? 'Mic API unavailable (use Chrome/Edge)'
          : 'Enable mic for voice commands';

  return (
    <>
      <header className="sticky top-0 z-40 bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto py-0.5" role="group" aria-label="Language selection">
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = opt.key === lang;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onSelectLang(opt.key)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 ${
                    active
                      ? 'bg-teal-500 text-slate-950'
                      : 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0" role="group" aria-label="Text size controls">
            <span className="hidden sm:inline text-xs font-medium text-slate-300 whitespace-nowrap">
              Text Size
            </span>
            <button
              type="button"
              onClick={() => onChangeZoom(-0.15)}
              aria-label="Decrease text size"
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs flex items-center justify-center gap-1 whitespace-nowrap shrink-0"
            >
              <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>A-</span>
            </button>
            <span className="text-xs font-bold tabular-nums min-w-[3rem] text-center text-teal-300">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => onChangeZoom(0.15)}
              aria-label="Increase text size"
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs flex items-center justify-center gap-1 whitespace-nowrap shrink-0"
            >
              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
              <span>A+</span>
            </button>
          </div>
        </div>
      </header>

      <div className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span
              className={`font-semibold ${
                micState === 'granted'
                  ? 'text-teal-800'
                  : micState === 'denied'
                    ? 'text-red-700'
                    : 'text-slate-700'
              }`}
            >
              {micLabel}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRequestMic}
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Enable Mic</span>
              </button>
              <button
                type="button"
                onClick={onOpenMicHelp}
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Fix Blocked Mic</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="tel:108"
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
              <span>108 Ambulance</span>
            </a>
            <a
              href="tel:112"
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
              <span>112 SOS</span>
            </a>
            <button
              type="button"
              onClick={onOpenEmergencyId}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold whitespace-nowrap shrink-0"
            >
              Elder Emergency ID
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
