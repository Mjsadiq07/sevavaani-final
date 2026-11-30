import {CheckCircle2, Clock, Trash2, Volume2, XCircle} from 'lucide-react';
import {I18N} from '../i18n/translations';
import type {DoseStatus, LanguageCode, MedicineItem} from '../types/sevavaani';

interface MedicinesPanelProps {
  lang: LanguageCode;
  medicines: MedicineItem[];
  onListen: (med: MedicineItem) => void;
  onSetStatus: (id: string, status: DoseStatus) => void;
  onDelete: (id: string) => void;
}

export function MedicinesPanel({
  lang,
  medicines,
  onListen,
  onSetStatus,
  onDelete,
}: MedicinesPanelProps) {
  const t = I18N[lang];

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
      <div className="flex items-center justify-between gap-4 mb-5">
        <h2 className="text-lg sm:text-xl font-bold text-slate-900">{t.hdrMeds}</h2>
        <span className="text-xs font-semibold text-slate-500 tabular-nums whitespace-nowrap">
          {medicines.filter((m) => m.status === 'taken').length} / {medicines.length} completed
        </span>
      </div>

      {medicines.length === 0 ? (
        <p className="text-sm text-slate-600 py-6 text-center">
          No reminders scheduled yet. Add one from the Caregiver tab.
        </p>
      ) : (
        <div className="divide-y divide-slate-200">
          {medicines.map((med) => {
            const statusText =
              med.status === 'taken'
                ? 'Taken'
                : med.status === 'missed'
                  ? `Missed (${med.missedCount}x)`
                  : 'Scheduled';

            return (
              <article
                key={med.id}
                className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{med.name}</h3>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span
                      className={`text-xs font-bold ${
                        med.status === 'taken'
                          ? 'text-teal-700'
                          : med.status === 'missed'
                            ? 'text-red-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {statusText}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-amber-900">{med.visual}</p>
                  <p className="text-xs sm:text-sm text-slate-600 flex items-center gap-1.5 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                    <span>{med.time}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onListen(med)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    <span>Listen</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSetStatus(med.id, med.status === 'taken' ? 'pending' : 'taken')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                      med.status === 'taken'
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>{med.status === 'taken' ? 'Taken' : 'Mark Taken'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSetStatus(med.id, 'missed')}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-800 text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Missed</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(med.id)}
                    aria-label={`Remove ${med.name}`}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-red-700 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
