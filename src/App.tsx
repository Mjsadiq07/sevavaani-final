import {useCallback, useEffect, useState} from 'react';
import {
  AlarmClock,
  Building2,
  HeartPulse,
  Hospital,
  LogOut,
  MapPin,
  Mic,
  Phone,
  Pill,
  Users,
  Volume2,
} from 'lucide-react';
import {AuthGate} from './components/AuthGate';
import {CaregiverPanel} from './components/CaregiverPanel';
import {DoctorsPanel} from './components/DoctorsPanel';
import {HospitalPanel} from './components/HospitalPanel';
import {MedicinesPanel} from './components/MedicinesPanel';
import {Modals, type ActiveModal} from './components/Modals';
import {TopBar} from './components/TopBar';
import {VoiceStage} from './components/VoiceStage';
import {useVoiceAssistant} from './hooks/useVoiceAssistant';
import {I18N} from './i18n/translations';
import {api, type RegisterPayload} from './services/api';
import type {
  CaregiverAlert,
  CityPreset,
  DoctorItem,
  DoseStatus,
  LanguageCode,
  MedicineItem,
  TabId,
  UserProfile,
  WayfindingStep,
} from './types/sevavaani';

const DEFAULT_DOCTORS: DoctorItem[] = [
  {
    id: 'doc-1',
    name: 'Dr. Ramesh Rao · Family Clinic',
    dist: '0.6 km (7 min walk)',
    open: 'Open till 9:00 PM',
    lat: 12.9784,
    lon: 77.6408,
    specialty: 'General Physician',
  },
  {
    id: 'doc-2',
    name: 'Government Primary Health Centre',
    dist: '1.2 km (5 min auto)',
    open: 'Open 24 Hours',
    lat: 12.981,
    lon: 77.645,
    specialty: 'Emergency & Immunization',
  },
  {
    id: 'doc-3',
    name: 'Dr. Ananya Sharma · Elder Care & Diabetes',
    dist: '1.8 km (8 min auto)',
    open: 'Open till 8:30 PM',
    lat: 12.974,
    lon: 77.638,
    specialty: 'Geriatrics & Diabetes',
  },
];

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [medicines, setMedicines] = useState<MedicineItem[]>([]);
  const [alerts, setAlerts] = useState<CaregiverAlert[]>([]);
  const [doctors, setDoctors] = useState<DoctorItem[]>(DEFAULT_DOCTORS);
  const [locationStatus, setLocationStatus] = useState('Showing clinics near your registered city');
  const [doctorsLoading, setDoctorsLoading] = useState(false);

  const [lang, setLang] = useState<LanguageCode>('en');
  const [zoom, setZoom] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [ivrMessage, setIvrMessage] = useState(
    'Welcome to SevaVaani. Press 1 for Today’s Medicine, 2 for Nearest Doctor, 9 for 108 Ambulance.',
  );
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [savingMed, setSavingMed] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const voice = useVoiceAssistant(lang);
  const t = I18N[lang];

  useEffect(() => {
    document.documentElement.style.setProperty('--zoom', String(zoom));
  }, [zoom]);

  const applyAuthData = useCallback(
    (data: {
      token: string;
      profile: UserProfile;
      medicines: MedicineItem[];
      alerts: CaregiverAlert[];
      preferences: {lang: LanguageCode; zoom: number};
    }) => {
      setToken(data.token);
      setProfile(data.profile);
      setMedicines(data.medicines);
      setAlerts(data.alerts);
      if (data.preferences?.lang) setLang(data.preferences.lang);
      if (data.preferences?.zoom) setZoom(data.preferences.zoom);
      setLocationStatus(`Showing doctors near ${data.profile.city}`);
      setAuthError(null);
      setBannerError(null);

      api
        .getDoctors(data.token, {
          lat: 12.9784,
          lon: 77.6408,
          city: data.profile.city,
          live: false,
        })
        .then((res) => setDoctors(res.doctors))
        .catch(() => {});

      voice.speakText(
        `Namaste ${data.profile.name}! Welcome to SevaVaani. Tap the microphone to speak or type your question.`,
      );
    },
    [voice],
  );

  const handleSelectLang = async (nextLang: LanguageCode) => {
    setLang(nextLang);
    voice.setAssistantReply(I18N[nextLang].defaultReply);
    if (token) {
      api.updatePreferences(token, {lang: nextLang}).catch(() => {});
    }
  };

  const handleChangeZoom = (delta: number) => {
    const nextZoom = Math.min(1.6, Math.max(0.85, Number((zoom + delta).toFixed(2))));
    setZoom(nextZoom);
    if (token) {
      api.updatePreferences(token, {zoom: nextZoom}).catch(() => {});
    }
  };

  const handleRegister = async (payload: RegisterPayload) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await api.register(payload);
      applyAuthData(res);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogin = async (identifier: string, name: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await api.login(identifier, name);
      applyAuthData(res);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDemoSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await api.demoLogin();
      applyAuthData(res);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Demo sign-in failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setToken(null);
    setActiveTab('home');
    setBannerError(null);
  };

  const handleVoiceOrTextQuery = async (query: string) => {
    voice.setTranscript(query);
    if (token) {
      try {
        const res = await api.queryVoice(token, query);
        setActiveTab(res.targetTab);
        voice.speakText(res.reply);
        return;
      } catch {
        // Fallback to local localized matching if network drops
      }
    }

    const lower = query.toLowerCase();
    if (
      lower.includes('doctor') ||
      lower.includes('near') ||
      lower.includes('clinic') ||
      lower.includes('डॉक्टर') ||
      lower.includes('డాక్టర్') ||
      lower.includes('மருத்துவர்') ||
      lower.includes('ഡോക്ടർ') ||
      lower.includes('ವೈದ್ಯ')
    ) {
      setActiveTab('transit');
      voice.speakText(`${doctors[0].name} is ${doctors[0].dist} away and ${doctors[0].open}.`);
    } else if (
      lower.includes('desk') ||
      lower.includes('blood') ||
      lower.includes('lab') ||
      lower.includes('डेस्क') ||
      lower.includes('డెస్క్') ||
      lower.includes('டெஸ்க்') ||
      lower.includes('ഡെസ്ക്') ||
      lower.includes('ಡೆಸ್ಕ್')
    ) {
      setActiveTab('hospital');
      voice.speakText(`${t.wayfinding[0].step}: ${t.wayfinding[0].dir}`);
    } else {
      setActiveTab('home');
      const m = medicines[0] || t.meds[0];
      voice.speakText(`${profile?.name ?? ''}, take ${m.name} — ${m.visual}, ${m.time}.`);
    }
  };

  const handleDetectGps = () => {
    setActiveTab('transit');
    if (!navigator.geolocation) {
      setLocationStatus('GPS unavailable on this browser — showing local clinics.');
      return;
    }
    setDoctorsLoading(true);
    setLocationStatus('Detecting your live GPS location...');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const {latitude, longitude} = pos.coords;
        setLocationStatus(
          `Live GPS locked (${latitude.toFixed(3)}, ${longitude.toFixed(3)}) — loading nearest clinics...`,
        );
        try {
          if (token) {
            const res = await api.getDoctors(token, {
              lat: latitude,
              lon: longitude,
              city: profile?.city || 'Bengaluru',
              live: true,
            });
            setDoctors(res.doctors);
            if (res.doctors.length > 0) {
              voice.speakText(
                `Found ${res.doctors.length} nearby clinics. Closest is ${res.doctors[0].name}, ${res.doctors[0].dist}.`,
              );
            }
          }
          setLocationStatus(`Live GPS locked (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`);
        } catch {
          setLocationStatus('Showing nearest partner clinics.');
        } finally {
          setDoctorsLoading(false);
        }
      },
      () => {
        setDoctorsLoading(false);
        setLocationStatus('Location permission declined — select a city preset above.');
      },
    );
  };

  const handleSelectPreset = async (preset: CityPreset) => {
    setLocationStatus(`Showing doctors near ${preset.label}`);
    if (token) {
      setDoctorsLoading(true);
      try {
        const res = await api.getDoctors(token, {
          lat: preset.lat,
          lon: preset.lon,
          city: preset.label,
          live: false,
        });
        setDoctors(res.doctors);
        voice.speakText(`Showing doctors near ${preset.label}. Closest is ${res.doctors[0]?.name}.`);
      } catch {
        setBannerError('Could not load preset clinics.');
      } finally {
        setDoctorsLoading(false);
      }
    }
  };

  const handleAddMedicine = async (payload: {
    name: string;
    visual: string;
    time: string;
    category: 'medicine' | 'vaccine';
  }) => {
    if (!token) return;
    setSavingMed(true);
    setBannerError(null);
    try {
      const res = await api.addMedicine(token, payload);
      setMedicines(res.medicines);
      setActiveTab('home');
      voice.speakText(`Added reminder for ${payload.name} to ${profile?.name}'s schedule.`);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to save medicine.');
    } finally {
      setSavingMed(false);
    }
  };

  const handleSetMedicineStatus = async (id: string, status: DoseStatus) => {
    if (!token) return;
    setBannerError(null);
    try {
      const res = await api.updateMedicineStatus(token, id, status);
      setMedicines(res.medicines);
      setAlerts(res.alerts);
      if (res.triggeredAlert) {
        voice.speakText(res.triggeredAlert.message);
      } else if (status === 'taken') {
        voice.speakText(`Marked ${res.medicine.name} as taken. Great job!`);
      }
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to update medicine status.');
    }
  };

  const handleDeleteMedicine = async (id: string) => {
    if (!token) return;
    try {
      const res = await api.deleteMedicine(token, id);
      setMedicines(res.medicines);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to delete reminder.');
    }
  };

  const handleTriggerMissedAlert = async () => {
    if (!token) return;
    try {
      const res = await api.triggerMissedAlert(token, medicines[0]?.name);
      setAlerts(res.alerts);
      voice.speakText(res.alert.message);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Could not dispatch alert.');
    }
  };

  const handlePressIvr = async (key: string) => {
    if (token) {
      try {
        const res = await api.pressIvr(token, key);
        setIvrMessage(res.message);
        voice.speakText(res.message);
        return;
      } catch {
        // Fallback below
      }
    }
    const fallback = 'Selected IVR option.';
    setIvrMessage(fallback);
    voice.speakText(fallback);
  };

  const handleReadFullScreen = () => {
    const first = medicines[0] || t.meds[0];
    voice.speakText(
      `Namaste ${profile?.name ?? ''}. ${first.name}, ${first.visual}, ${first.time}.`,
    );
  };

  const handleDoseCall = () => {
    const first = medicines[0] || t.meds[0];
    voice.speakText(
      `Incoming SevaVaani Reminder Call: Namaste ${profile?.name ?? ''}! It is 8 AM. Please take ${first.name}, ${first.visual}, ${first.time}.`,
    );
  };

  const handleReadEmergencyId = () => {
    if (!profile) return;
    voice.speakText(
      `Emergency ID: ${profile.name}, age ${profile.age}, Blood group ${profile.blood}, located in ${profile.city}. Conditions: ${profile.conditions}. Emergency contact: ${profile.careName}, ${profile.carePhone}.`,
    );
  };

  const navTabs: Array<{id: TabId; label: string; icon: typeof Pill}> = [
    {id: 'home', label: t.tabHome, icon: Pill},
    {id: 'transit', label: t.tabTransit, icon: Hospital},
    {id: 'hospital', label: t.tabHospital, icon: Building2},
    {id: 'caregiver', label: t.tabCaregiver, icon: Users},
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24 md:pb-12">
      <TopBar
        lang={lang}
        onSelectLang={handleSelectLang}
        zoom={zoom}
        onChangeZoom={handleChangeZoom}
        micState={voice.micState}
        onRequestMic={() => voice.requestMicAccess(() => setActiveModal('micHelp'))}
        onOpenMicHelp={() => setActiveModal('micHelp')}
        onOpenEmergencyId={() => setActiveModal('id')}
      />

      {!token || !profile ? (
        <AuthGate
          lang={lang}
          initialProfile={profile}
          loading={authLoading}
          error={authError}
          onRegister={handleRegister}
          onLogin={handleLogin}
          onDemoSignIn={handleDemoSignIn}
          onDictateField={(onResult, options) =>
            voice.dictateIntoField(onResult, {
              ...options,
              onBlocked: () => setActiveModal('micHelp'),
            })
          }
        />
      ) : (
        <main className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-7 space-y-6">
          {/* Patient Header Card */}
          <section className="bg-teal-800 text-white rounded-3xl p-5 sm:p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-13 h-13 rounded-2xl bg-white text-teal-800 flex items-center justify-center shrink-0">
                  <HeartPulse className="w-7 h-7" aria-hidden="true" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight">SevaVaani</h1>
                  <p className="text-sm text-teal-100">{t.subtitle}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleReadFullScreen}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                  <span>{t.readScreen}</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>{t.editProfile}</span>
                </button>
              </div>
            </div>

            <div className="mt-4 rounded-2xl bg-slate-950/25 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span>
                Namaste, <strong>{profile.name}</strong>
                <span className="mx-1.5 text-teal-200/70" aria-hidden="true">·</span>
                <span className="tabular-nums">{profile.age} yrs</span>
                <span className="mx-1.5 text-teal-200/70" aria-hidden="true">·</span>
                <span>{profile.blood}</span>
              </span>
              <span className="text-teal-100">
                {profile.email}
                <span className="mx-1.5 text-teal-200/70" aria-hidden="true">·</span>
                {profile.city}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setActiveModal('wake');
                  voice.speakText(`Hi ${profile.name}, I'm SevaVaani! How can I help you today?`);
                }}
                className="min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.wakeDemo}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('call')}
                className="min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.callAccess}</span>
              </button>
              <button
                type="button"
                onClick={handleDetectGps}
                className="min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.gpsTop}</span>
              </button>
              <button
                type="button"
                onClick={handleDoseCall}
                className="min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <AlarmClock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.doseCall}</span>
              </button>
            </div>
          </section>

          {bannerError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800"
            >
              {bannerError}
            </div>
          )}

          {/* Desktop 2-column split: Voice Companion (left) + Active Health Tab (right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5">
              <VoiceStage
                lang={lang}
                isListening={voice.isListening}
                audioLevel={voice.audioLevel}
                transcript={voice.transcript}
                assistantReply={voice.assistantReply}
                micNote={voice.micNote}
                onToggleVoice={() =>
                  voice.toggleVoice(handleVoiceOrTextQuery, () => setActiveModal('micHelp'))
                }
                onSubmitQuery={handleVoiceOrTextQuery}
                onReplayReply={() => voice.speakText(voice.assistantReply)}
              />
            </div>

            <div className="lg:col-span-7 space-y-4">
              {/* Desktop / Tablet Segmented Tab Bar */}
              <div
                className="hidden md:grid grid-cols-4 gap-2 bg-slate-200/70 p-1.5 rounded-2xl"
                role="tablist"
                aria-label="Care workspace sections"
              >
                {navTabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTab(tab.id)}
                      className={`min-h-[46px] px-3 py-2 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-teal-700 text-white shadow-sm'
                          : 'text-slate-700 hover:bg-white/70'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {activeTab === 'home' && (
                <MedicinesPanel
                  lang={lang}
                  medicines={medicines}
                  onListen={(med) => voice.speakText(`${med.name}. ${med.visual}. ${med.time}`)}
                  onSetStatus={handleSetMedicineStatus}
                  onDelete={handleDeleteMedicine}
                />
              )}

              {activeTab === 'transit' && (
                <DoctorsPanel
                  lang={lang}
                  doctors={doctors}
                  locationStatus={locationStatus}
                  loading={doctorsLoading}
                  onDetectGps={handleDetectGps}
                  onSelectPreset={handleSelectPreset}
                  onSpeakDoctor={(doc) => voice.speakText(`${doc.name}, ${doc.dist}, ${doc.open}`)}
                  onVoiceBook={(doc) =>
                    voice.speakText(
                      `Appointment slot requested for ${profile.name} with ${doc.name}. Confirmation sent to ${profile.email}.`,
                    )
                  }
                />
              )}

              {activeTab === 'hospital' && (
                <HospitalPanel
                  lang={lang}
                  onGuideMe={(step: WayfindingStep) =>
                    voice.speakText(`${step.step}. ${step.dir}`)
                  }
                />
              )}

              {activeTab === 'caregiver' && (
                <CaregiverPanel
                  lang={lang}
                  profile={profile}
                  alerts={alerts}
                  saving={savingMed}
                  onAddMedicine={handleAddMedicine}
                  onTriggerMissedAlert={handleTriggerMissedAlert}
                />
              )}
            </div>
          </div>
        </main>
      )}

      {/* Mobile Fixed Bottom Thumb-Zone Navigation (logged-in view only) */}
      {token && profile && (
        <nav
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200"
          aria-label="Mobile navigation"
        >
          <div className="grid grid-cols-4 h-16">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors ${
                    active ? 'text-teal-700' : 'text-slate-500'
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                  <span className="truncate max-w-[84px]">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Desktop Floating Quick Wake Button */}
      {token && profile && (
        <div className="hidden md:flex fixed bottom-5 right-5 z-40 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveModal('id')}
            className="min-h-[46px] px-4 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-sm shadow-lg whitespace-nowrap"
          >
            SOS ID
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveModal('wake');
              voice.speakText(`Hi ${profile.name}, I'm SevaVaani! How can I help you today?`);
            }}
            className="min-h-[46px] px-5 py-2.5 rounded-full bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm shadow-lg inline-flex items-center gap-2 whitespace-nowrap"
          >
            <HeartPulse className="w-4 h-4" aria-hidden="true" />
            <span>Hey SevaVaani</span>
          </button>
        </div>
      )}

      <Modals
        activeModal={activeModal}
        profile={profile}
        ivrMessage={ivrMessage}
        onClose={() => setActiveModal(null)}
        onSpeakNow={() => {
          setActiveModal(null);
          voice.toggleVoice(handleVoiceOrTextQuery, () => setActiveModal('micHelp'));
        }}
        onFindDoctor={() => {
          setActiveModal(null);
          handleDetectGps();
        }}
        onOpenEmergencyId={() => setActiveModal('id')}
        onPressIvr={handlePressIvr}
        onReadEmergencyId={handleReadEmergencyId}
        onRetryMic={() => {
          setActiveModal(null);
          voice.requestMicAccess(() => setActiveModal('micHelp'));
        }}
      />
    </div>
  );
}
