import {useState, type FormEvent} from 'react';
import {AlertTriangle, BellRing, Plus} from 'lucide-react';
import {I18N} from '../i18n/translations';
import type {CaregiverAlert, LanguageCode, UserProfile} from '../types/sevavaani';

interface CaregiverPanelProps {
  lang: LanguageCode;
  profile: UserProfile;
  alerts: CaregiverAlert[];
  saving: boolean;
  onAddMedicine: (payload: {
    name: string;
    visual: string;
    time: string;
    category: 'medicine' | 'vaccine';
  }) => Promise<void>;
  onTriggerMissedAlert: () => Promise<void>;
}

export function CaregiverPanel({
  lang,
  profile,
  alerts,
  saving,
  onAddMedicine,
  onTriggerMissedAlert,
}: CaregiverPanelProps) {
  const t = I18N[lang];
  const [name, setName] = useState('');
  const [visual, setVisual] = useState('');
  const [time, setTime] = useState('');
  const [category, setCategory] = useState<'medicine' | 'vaccine'>('medicine');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onAddMedicine({
      name: name.trim(),
      visual: visual.trim() || 'Standard tablet',
      time: time.trim() || '9:00 AM · Daily',
      category,
    });
    setName('');
    setVisual('');
    setTime('');
    setCategory('medicine');
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-6">
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900">{t.hdrCaregiver}</h2>
        <p className="text-sm text-slate-600 mt-1">{t.caregiverDesc}</p>
      </div>

      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm space-y-1">
        <div>
          <span className="font-bold text-slate-900">Patient:</span>{' '}
          <span className="text-slate-700">
            {profile.name} ({profile.age} yrs) · {profile.email}
          </span>
        </div>
        <div>
          <span className="font-bold text-slate-900">Primary Caregiver:</span>{' '}
          <span className="text-slate-700">
            {profile.careName} · {profile.carePhone}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Medicine Name (e.g., Telma 40)"
            aria-label="Medicine Name"
            className="min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm sm:text-base focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as 'medicine' | 'vaccine')}
            aria-label="Reminder category"
            className="min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm sm:text-base focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
          >
            <option value="medicine">Daily Medicine</option>
            <option value="vaccine">Child / Adult Vaccination</option>
          </select>
        </div>

        <input
          value={visual}
          onChange={(e) => setVisual(e.target.value)}
          placeholder="Visual Shape & Color (e.g., Small white round tablet)"
          aria-label="Visual Shape and Color"
          className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm sm:text-base focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
        />

        <input
          value={time}
          onChange={(e) => setTime(e.target.value)}
          placeholder="Timing (e.g., 8:00 AM · After Breakfast)"
          aria-label="Timing"
          className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm sm:text-base focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
        />

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{saving ? 'Saving...' : t.btnAddMed}</span>
        </button>
      </form>

      <div className="pt-4 border-t border-slate-200 space-y-4">
        <button
          type="button"
          onClick={onTriggerMissedAlert}
          className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2"
        >
          <AlertTriangle className="w-4 h-4" aria-hidden="true" />
          <span>{t.btnMissedTest}</span>
        </button>

        {alerts.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <BellRing className="w-4 h-4 text-red-600" aria-hidden="true" />
              <span>Dispatched Family Alerts ({alerts.length})</span>
            </h3>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl px-4">
              {alerts.slice(0, 5).map((alert) => (
                <div key={alert.id} className="py-3 text-xs sm:text-sm">
                  <p className="font-semibold text-slate-900">{alert.message}</p>
                  <p className="text-slate-600 mt-0.5">
                    {alert.recipient} · {alert.channel} ·{' '}
                    <span className="tabular-nums">
                      {new Date(alert.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
