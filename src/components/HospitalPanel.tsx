import {Navigation, Volume2} from 'lucide-react';
import {I18N} from '../i18n/translations';
import type {LanguageCode, WayfindingStep} from '../types/sevavaani';

interface HospitalPanelProps {
  lang: LanguageCode;
  onGuideMe: (step: WayfindingStep) => void;
}

export function HospitalPanel({lang, onGuideMe}: HospitalPanelProps) {
  const t = I18N[lang];

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
      <div className="flex items-center justify-between gap-3 mb-5">
        <h2 className="text-lg sm:text-xl font-bold text-slate-900">{t.hdrWayfinding}</h2>
        <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1 whitespace-nowrap">
          <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Audio Desk Directions</span>
        </span>
      </div>

      <div className="divide-y divide-slate-200">
        {t.wayfinding.map((item) => (
          <article
            key={item.id}
            className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">{item.step}</h3>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="text-xs font-semibold text-teal-800">{item.floor}</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{item.dir}</p>
            </div>

            <button
              type="button"
              onClick={() => onGuideMe(item)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Volume2 className="w-4 h-4" aria-hidden="true" />
              <span>Guide Me</span>
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
