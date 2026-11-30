import {useEffect} from 'react';
import {HeartPulse, LocateFixed, Mic, PhoneOff, Volume2, X} from 'lucide-react';
import type {UserProfile} from '../types/sevavaani';

export type ActiveModal = 'wake' | 'call' | 'id' | 'micHelp' | null;

interface ModalsProps {
  activeModal: ActiveModal;
  profile: UserProfile | null;
  ivrMessage: string;
  onClose: () => void;
  onSpeakNow: () => void;
  onFindDoctor: () => void;
  onOpenEmergencyId: () => void;
  onPressIvr: (key: string) => void;
  onReadEmergencyId: () => void;
  onRetryMic: () => void;
}

const IVR_KEYS = [
  {key: '1', label: 'Medicines'},
  {key: '2', label: 'Near Doctor'},
  {key: '3', label: 'Call Family'},
  {key: '4', label: 'Vaccines'},
  {key: '5', label: 'Hospital Desk'},
  {key: '9', label: '108 SOS', danger: true},
];

export function Modals({
  activeModal,
  profile,
  ivrMessage,
  onClose,
  onSpeakNow,
  onFindDoctor,
  onOpenEmergencyId,
  onPressIvr,
  onReadEmergencyId,
  onRetryMic,
}: ModalsProps) {
  useEffect(() => {
    if (!activeModal) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeModal, onClose]);

  if (!activeModal) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-4 sm:hidden" aria-hidden="true" />

        {activeModal === 'wake' && (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-teal-700 text-white flex items-center justify-center mx-auto">
              <HeartPulse className="w-8 h-8" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">Hi, I'm SevaVaani</h3>
              <p className="text-sm text-slate-600 mt-1">
                Say “Which tablet after lunch?” or “Find nearby doctor”.
              </p>
            </div>
            <div className="grid gap-2.5 pt-2">
              <button
                type="button"
                onClick={onSpeakNow}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold inline-flex items-center justify-center gap-2"
              >
                <Mic className="w-4 h-4" aria-hidden="true" />
                <span>Speak Now</span>
              </button>
              <button
                type="button"
                onClick={onFindDoctor}
                className="min-h-[48px] px-5 py-3 rounded-xl border-2 border-teal-700 text-teal-800 hover:bg-teal-50 font-bold inline-flex items-center justify-center gap-2"
              >
                <LocateFixed className="w-4 h-4" aria-hidden="true" />
                <span>Find Nearest Doctor</span>
              </button>
              <button
                type="button"
                onClick={onOpenEmergencyId}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold"
              >
                Open Emergency Medical Card
              </button>
            </div>
          </div>
        )}

        {activeModal === 'call' && (
          <div className="text-center space-y-4">
            <div className="bg-slate-900 text-white rounded-2xl p-4">
              <div className="text-xs font-bold text-teal-300">CONNECTED · VOICE + KEYPAD IVR</div>
              <div className="text-xl font-bold mt-1 tabular-nums">1800-SEVA-VAANI</div>
              <p className="text-sm text-slate-200 mt-2 leading-relaxed">“{ivrMessage}”</p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {IVR_KEYS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onPressIvr(item.key)}
                  className={`min-h-[60px] rounded-xl border font-bold text-base flex flex-col items-center justify-center ${
                    item.danger
                      ? 'bg-red-50 border-red-300 text-red-800 hover:bg-red-100'
                      : 'bg-slate-100 border-slate-300 text-slate-900 hover:bg-slate-200'
                  }`}
                >
                  <span className="tabular-nums">{item.key}</span>
                  <span className="text-xs font-semibold text-slate-600">{item.label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold inline-flex items-center justify-center gap-2"
            >
              <PhoneOff className="w-4 h-4" aria-hidden="true" />
              <span>End Call</span>
            </button>
          </div>
        )}

        {activeModal === 'id' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-red-800">Elder Emergency Medical ID</h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm space-y-2 leading-relaxed text-slate-900">
              {profile ? (
                <>
                  <div>
                    <strong>Patient:</strong> {profile.name} (Age {profile.age})
                  </div>
                  <div>
                    <strong>Blood Group:</strong> {profile.blood} · <strong>City:</strong>{' '}
                    {profile.city}
                  </div>
                  <div>
                    <strong>Conditions / Allergies:</strong> {profile.conditions}
                  </div>
                  <div>
                    <strong>Email Backup:</strong> {profile.email}
                  </div>
                  <div>
                    <strong>Emergency Caregiver:</strong> {profile.careName} ({profile.carePhone})
                  </div>
                </>
              ) : (
                <p>Sign in or select Demo Profile to populate your personalized Emergency Medical ID.</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onReadEmergencyId}
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold inline-flex items-center justify-center gap-2"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                <span>Read ID Aloud</span>
              </button>
              <a
                href="tel:108"
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold inline-flex items-center justify-center"
              >
                Dial 108 Now
              </a>
            </div>
          </div>
        )}

        {activeModal === 'micHelp' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-slate-900">How to Enable Microphone Access</h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="text-sm text-slate-700 space-y-3 leading-relaxed">
              <p>
                <strong>1. Browser Address Bar:</strong> Click the lock or tune icon beside the URL
                in Chrome or Edge, set <strong>Microphone = Allow</strong>, and reload.
              </p>
              <p>
                <strong>2. Use HTTPS or localhost:</strong> Browsers restrict microphone permissions on
                untrusted origins. Always run SevaVaani over HTTPS or localhost.
              </p>
              <p>
                <strong>3. OS Privacy Settings:</strong> Verify your system privacy settings allow
                your browser to access the microphone, or use the text input bar inside the voice
                assistant card anytime.
              </p>
            </div>

            <button
              type="button"
              onClick={onRetryMic}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold"
            >
              Test Microphone Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
