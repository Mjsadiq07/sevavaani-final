import type {
  AppStateResponse,
  AuthResponse,
  CaregiverAlert,
  DoctorItem,
  DoseStatus,
  LanguageCode,
  MedicineItem,
  TabId,
} from '../types/sevavaani';

async function request<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {...options, headers});
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === 'string'
        ? data.error
        : typeof data?.detail === 'string'
          ? data.detail
          : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export interface RegisterPayload {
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

export const api = {
  register(payload: RegisterPayload): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(identifier: string, name: string): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({identifier, name}),
    });
  },

  demoLogin(): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/demo', {method: 'POST'});
  },

  getState(token: string): Promise<AppStateResponse> {
    return request<AppStateResponse>('/api/state', {method: 'GET'}, token);
  },

  updatePreferences(
    token: string,
    prefs: {lang?: LanguageCode; zoom?: number},
  ): Promise<{preferences: {lang: LanguageCode; zoom: number}}> {
    return request(
      '/api/preferences',
      {method: 'PUT', body: JSON.stringify(prefs)},
      token,
    );
  },

  addMedicine(
    token: string,
    payload: {name: string; visual: string; time: string; category?: 'medicine' | 'vaccine'},
  ): Promise<{medicine: MedicineItem; medicines: MedicineItem[]}> {
    return request(
      '/api/medicines',
      {method: 'POST', body: JSON.stringify(payload)},
      token,
    );
  },

  updateMedicineStatus(
    token: string,
    id: string,
    status: DoseStatus,
  ): Promise<{
    medicine: MedicineItem;
    medicines: MedicineItem[];
    alerts: CaregiverAlert[];
    triggeredAlert: CaregiverAlert | null;
  }> {
    return request(
      `/api/medicines/${encodeURIComponent(id)}/status`,
      {method: 'PATCH', body: JSON.stringify({status})},
      token,
    );
  },

  deleteMedicine(token: string, id: string): Promise<{medicines: MedicineItem[]}> {
    return request(
      `/api/medicines/${encodeURIComponent(id)}`,
      {method: 'DELETE'},
      token,
    );
  },

  triggerMissedAlert(
    token: string,
    medicineName?: string,
  ): Promise<{alert: CaregiverAlert; alerts: CaregiverAlert[]}> {
    return request(
      '/api/alerts/missed-dose',
      {method: 'POST', body: JSON.stringify({medicineName})},
      token,
    );
  },

  getDoctors(
    token: string,
    params: {lat: number; lon: number; city: string; live: boolean},
  ): Promise<{doctors: DoctorItem[]; source: string}> {
    const qs = new URLSearchParams({
      lat: String(params.lat),
      lon: String(params.lon),
      city: params.city,
      live: params.live ? '1' : '0',
    });
    return request(`/api/doctors?${qs.toString()}`, {method: 'GET'}, token);
  },

  queryVoice(
    token: string,
    query: string,
  ): Promise<{targetTab: TabId; reply: string}> {
    return request(
      '/api/voice/query',
      {method: 'POST', body: JSON.stringify({query})},
      token,
    );
  },

  pressIvr(token: string, key: string): Promise<{message: string}> {
    return request('/api/ivr/press', {method: 'POST', body: JSON.stringify({key})}, token);
  },
};
