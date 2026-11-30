import {useState, type FormEvent} from 'react';
import {HeartPulse, KeyRound, Mic, Sparkles, UserPlus} from 'lucide-react';
import {I18N} from '../i18n/translations';
import type {RegisterPayload} from '../services/api';
import type {LanguageCode, UserProfile} from '../types/sevavaani';

interface AuthGateProps {
  lang: LanguageCode;
  initialProfile?: UserProfile | null;
  loading: boolean;
  error: string | null;
  onRegister: (payload: RegisterPayload) => Promise<void>;
  onLogin: (identifier: string, name: string) => Promise<void>;
  onDemoSignIn: () => Promise<void>;
  onDictateField: (
    onResult: (spoken: string) => void,
    options?: {isEmail?: boolean},
  ) => Promise<void>;
}

const BLOOD_GROUPS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

export function AuthGate({
  lang,
  initialProfile,
  loading,
  error,
  onRegister,
  onLogin,
  onDemoSignIn,
  onDictateField,
}: AuthGateProps) {
  const t = I18N[lang];
  const [mode, setMode] = useState<'register' | 'login'>('register');

  const [name, setName] = useState(initialProfile?.name ?? '');
  const [age, setAge] = useState(initialProfile?.age ?? '');
  const [blood, setBlood] = useState(initialProfile?.blood ?? 'O+');
  const [email, setEmail] = useState(initialProfile?.email ?? '');
  const [phone, setPhone] = useState(initialProfile?.phone ?? '');
  const [city, setCity] = useState(initialProfile?.city ?? '');
  const [conditions, setConditions] = useState(initialProfile?.conditions ?? '');
  const [careName, setCareName] = useState(initialProfile?.careName ?? '');
  const [carePhone, setCarePhone] = useState(initialProfile?.carePhone ?? '');

  const [loginIdentifier, setLoginIdentifier] = useState(
    initialProfile?.email || initialProfile?.phone || '',
  );
  const [loginName, setLoginName] = useState(initialProfile?.name || '');

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onRegister({
      name,
      age,
      blood,
      email,
      phone,
      city,
      conditions,
      careName,
      carePhone,
    });
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onLogin(loginIdentifier, loginName);
  };

  const fillSampleForm = () => {
    setName('Smt. Lakshmi Devi');
    setAge('74');
    setBlood('O+');
    setEmail('lakshmi.family@gmail.com');
    setPhone('+91 98450 12345');
    setCity('Indiranagar, Bengaluru');
    setConditions('Hypertension, Diabetes · Allergy: Penicillin');
    setCareName('Rajesh (Son)');
    setCarePhone('+91 98765 43210');
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-5 bg-teal-800 text-white rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-14 h-14 rounded-2xl bg-white text-teal-800 flex items-center justify-center shrink-0">
              <HeartPulse className="w-8 h-8" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">SevaVaani</h1>
              <p className="text-teal-100 text-sm">{t.subtitle}</p>
            </div>
          </div>

          <p className="text-base text-teal-50 leading-relaxed mb-6">{t.authHeroSub}</p>

          <div className="space-y-4 border-t border-teal-700/80 pt-5 text-sm text-teal-50">
            <div>
              <h2 className="font-bold text-white">01. Visual & Voice Medicine Reminders</h2>
              <p className="text-teal-100/90 mt-0.5">
                Identifies tablets by shape and color in 6 Indian languages so elders never rely on tiny English labels.
              </p>
            </div>
            <div>
              <h2 className="font-bold text-white">02. Live GPS Clinics & Hospital Navigation</h2>
              <p className="text-teal-100/90 mt-0.5">
                Locate nearby clinics and hear step-by-step indoor directions for OPD rooms and blood test desks.
              </p>
            </div>
            <div>
              <h2 className="font-bold text-white">03. Caregiver Missed-Dose Escalation</h2>
              <p className="text-teal-100/90 mt-0.5">
                Automatically alerts family caregivers and displays a one-tap Elder Emergency Medical ID.
              </p>
            </div>
          </div>
        </section>

        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
          <div
            className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-xl mb-6"
            role="tablist"
            aria-label="Account mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => setMode('register')}
              className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors ${
                mode === 'register'
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>{t.tabRegisterMode}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => setMode('login')}
              className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors ${
                mode === 'login'
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>{t.tabLoginMode}</span>
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
            >
              {error}
            </div>
          )}

          {mode === 'register' ? (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <label htmlFor="reg-name" className="block text-sm font-bold text-slate-800 mb-1.5">
                  {t.lblRegName} *
                </label>
                <div className="flex gap-2">
                  <input
                    id="reg-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Smt. Lakshmi Devi"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-base focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                  />
                  <button
                    type="button"
                    onClick={() => onDictateField(setName)}
                    aria-label="Speak patient name"
                    className="min-h-[46px] min-w-[46px] rounded-xl border border-teal-600 bg-teal-50 text-teal-800 hover:bg-teal-100 flex items-center justify-center shrink-0"
                  >
                    <Mic className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-age" className="block text-sm font-bold text-slate-800 mb-1.5">
                    {t.lblRegAge} *
                  </label>
                  <input
                    id="reg-age"
                    type="number"
                    min={1}
                    max={120}
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="e.g., 74"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-base tabular-nums focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>
                <div>
                  <label htmlFor="reg-blood" className="block text-sm font-bold text-slate-800 mb-1.5">
                    {t.lblRegBlood} *
                  </label>
                  <select
                    id="reg-blood"
                    value={blood}
                    onChange={(e) => setBlood(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-base focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-sm font-bold text-slate-800 mb-1.5">
                  {t.lblRegEmail} *
                </label>
                <div className="flex gap-2">
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g., lakshmi.family@gmail.com"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-base focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                  />
                  <button
                    type="button"
                    onClick={() => onDictateField(setEmail, {isEmail: true})}
                    aria-label="Speak email address"
                    className="min-h-[46px] min-w-[46px] rounded-xl border border-teal-600 bg-teal-50 text-teal-800 hover:bg-teal-100 flex items-center justify-center shrink-0"
                  >
                    <Mic className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-phone" className="block text-sm font-bold text-slate-800 mb-1.5">
                    {t.lblRegPhone} *
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g., +91 98450 12345"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-base tabular-nums focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>
                <div>
                  <label htmlFor="reg-city" className="block text-sm font-bold text-slate-800 mb-1.5">
                    {t.lblRegCity} *
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="reg-city"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g., Indiranagar, Bengaluru"
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-base focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                    />
                    <button
                      type="button"
                      onClick={() => onDictateField(setCity)}
                      aria-label="Speak city or area"
                      className="min-h-[46px] min-w-[46px] rounded-xl border border-teal-600 bg-teal-50 text-teal-800 hover:bg-teal-100 flex items-center justify-center shrink-0"
                    >
                      <Mic className="w-5 h-5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="reg-conditions" className="block text-sm font-bold text-slate-800 mb-1.5">
                  {t.lblRegConditions}
                </label>
                <div className="flex gap-2">
                  <input
                    id="reg-conditions"
                    value={conditions}
                    onChange={(e) => setConditions(e.target.value)}
                    placeholder="e.g., Blood Pressure, Diabetes · Allergy: Penicillin"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-base focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                  />
                  <button
                    type="button"
                    onClick={() => onDictateField(setConditions)}
                    aria-label="Speak health conditions"
                    className="min-h-[46px] min-w-[46px] rounded-xl border border-teal-600 bg-teal-50 text-teal-800 hover:bg-teal-100 flex items-center justify-center shrink-0"
                  >
                    <Mic className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-care-name" className="block text-sm font-bold text-slate-800 mb-1.5">
                    {t.lblRegCareName} *
                  </label>
                  <input
                    id="reg-care-name"
                    required
                    value={careName}
                    onChange={(e) => setCareName(e.target.value)}
                    placeholder="e.g., Rajesh (Son)"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-base focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>
                <div>
                  <label htmlFor="reg-care-phone" className="block text-sm font-bold text-slate-800 mb-1.5">
                    {t.lblRegCarePhone} *
                  </label>
                  <input
                    id="reg-care-phone"
                    type="tel"
                    required
                    value={carePhone}
                    onChange={(e) => setCarePhone(e.target.value)}
                    placeholder="e.g., +91 98765 43210"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-base tabular-nums focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 min-h-[48px] px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-bold text-base transition-colors"
                >
                  {loading ? 'Saving profile...' : t.btnRegSubmit}
                </button>
                <button
                  type="button"
                  onClick={fillSampleForm}
                  className="min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold text-sm whitespace-nowrap"
                >
                  Fill Sample
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-id" className="block text-sm font-bold text-slate-800 mb-1.5">
                  {t.lblLoginIdentifier} *
                </label>
                <div className="flex gap-2">
                  <input
                    id="login-id"
                    required
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="e.g., lakshmi.family@gmail.com"
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-base focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                  />
                  <button
                    type="button"
                    onClick={() => onDictateField(setLoginIdentifier, {isEmail: true})}
                    aria-label="Speak registered email or phone"
                    className="min-h-[46px] min-w-[46px] rounded-xl border border-teal-600 bg-teal-50 text-teal-800 hover:bg-teal-100 flex items-center justify-center shrink-0"
                  >
                    <Mic className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="login-name" className="block text-sm font-bold text-slate-800 mb-1.5">
                  {t.lblLoginName} *
                </label>
                <input
                  id="login-name"
                  required
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  placeholder="e.g., Smt. Lakshmi Devi"
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-base focus:outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-bold text-base transition-colors"
              >
                {loading ? 'Signing in...' : t.btnLoginSubmit}
              </button>
            </form>
          )}

          <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between flex-wrap gap-3">
            <span className="text-xs text-slate-500">
              Want to explore immediately with sample medicines and caregiver alerts?
            </span>
            <button
              type="button"
              disabled={loading}
              onClick={onDemoSignIn}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-sm inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <span>{t.btnDemoFill}</span>
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
