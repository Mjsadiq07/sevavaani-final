export type LanguageCode = 'en' | 'hi' | 'te' | 'ta' | 'ml' | 'kn';

export type TabId = 'home' | 'transit' | 'hospital' | 'caregiver';

export type DoseStatus = 'pending' | 'taken' | 'missed';

export interface UserProfile {
  id: string;
  name: string;
  age: string;
  blood: string;
  email: string;
  phone: string;
  city: string;
  conditions: string;
  careName: string;
  carePhone: string;
}

export interface MedicineItem {
  id: string;
  name: string;
  visual: string;
  time: string;
  category: 'medicine' | 'vaccine';
  status: DoseStatus;
  missedCount: number;
}

export interface DoctorItem {
  id: string;
  name: string;
  dist: string;
  open: string;
  lat: number;
  lon: number;
  specialty?: string;
}

export interface WayfindingStep {
  id: string;
  step: string;
  dir: string;
  floor: string;
}

export interface CaregiverAlert {
  id: string;
  message: string;
  recipient: string;
  channel: string;
  createdAt: string;
}

export interface AppStateResponse {
  profile: UserProfile;
  medicines: MedicineItem[];
  alerts: CaregiverAlert[];
  preferences: {
    lang: LanguageCode;
    zoom: number;
  };
}

export interface AuthResponse extends AppStateResponse {
  token: string;
}

export interface CityPreset {
  label: string;
  lat: number;
  lon: number;
}
