import {ExternalLink, LocateFixed, MapPin, Mic, Volume2} from 'lucide-react';
import {CITY_PRESETS, I18N} from '../i18n/translations';
import type {CityPreset, DoctorItem, LanguageCode} from '../types/sevavaani';

interface DoctorsPanelProps {
  lang: LanguageCode;
  doctors: DoctorItem[];
  locationStatus: string;
  loading: boolean;
  onDetectGps: () => void;
  onSelectPreset: (preset: CityPreset) => void;
  onSpeakDoctor: (doc: DoctorItem) => void;
  onVoiceBook: (doc: DoctorItem) => void;
}

export function DoctorsPanel({
  lang,
  doctors,
  locationStatus,
  loading,
  onDetectGps,
  onSelectPreset,
  onSpeakDoctor,
  onVoiceBook,
}: DoctorsPanelProps) {
  const t = I18N[lang];

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-lg sm:text-xl font-bold text-slate-900">{t.hdrDoctors}</h2>
        <button
          type="button"
          onClick={onDetectGps}
          disabled={loading}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <LocateFixed className="w-4 h-4" aria-hidden="true" />
          <span>{loading ? 'Locating...' : 'Allow GPS Location'}</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label="City clinic presets">
        {CITY_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onSelectPreset(preset)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold whitespace-nowrap"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <p className="text-sm font-semibold text-teal-800 mb-4 flex items-center gap-1.5">
        <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{locationStatus}</span>
      </p>

      <div className="divide-y divide-slate-200">
        {doctors.map((doc) => {
          const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(doc.name)}`;
          return (
            <article
              key={doc.id}
              className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">{doc.name}</h3>
                <p className="text-sm text-teal-800 font-semibold tabular-nums">
                  <span>{doc.dist}</span>
                  <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                  <span>{doc.open}</span>
                  {doc.specialty && (
                    <>
                      <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                      <span className="text-slate-600 font-medium">{doc.specialty}</span>
                    </>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onSpeakDoctor(doc)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-teal-700 text-teal-800 hover:bg-teal-50 text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                  <span>Read</span>
                </button>
                <button
                  type="button"
                  onClick={() => onVoiceBook(doc)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Mic className="w-4 h-4" aria-hidden="true" />
                  <span>Voice Book</span>
                </button>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 hover:bg-slate-50 text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>Directions</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
