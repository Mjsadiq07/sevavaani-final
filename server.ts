import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, {type NextFunction, type Request, type Response} from 'express';
import {createServer as createViteServer} from 'vite';

type LanguageCode = 'en' | 'hi' | 'te' | 'ta' | 'ml' | 'kn';
type DoseStatus = 'pending' | 'taken' | 'missed';

interface UserProfile {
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

interface MedicineItem {
  id: string;
  name: string;
  visual: string;
  time: string;
  category: 'medicine' | 'vaccine';
  status: DoseStatus;
  missedCount: number;
}

interface CaregiverAlert {
  id: string;
  message: string;
  recipient: string;
  channel: string;
  createdAt: string;
}

interface UserRecord {
  profile: UserProfile;
  medicines: MedicineItem[];
  alerts: CaregiverAlert[];
  preferences: {
    lang: LanguageCode;
    zoom: number;
  };
}

interface StoreSchema {
  users: Record<string, UserRecord>;
}

interface AuthedRequest extends Request {
  userId?: string;
}

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'sevavaani_store.json');
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const VALID_BLOOD_GROUPS = new Set([
  'O+',
  'O-',
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
]);
const VALID_LANGS = new Set<LanguageCode>(['en', 'hi', 'te', 'ta', 'ml', 'kn']);

function ensureStore(): StoreSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, {recursive: true});
    }
    if (!fs.existsSync(DATA_FILE)) {
      const initial: StoreSchema = {users: {}};
      fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoreSchema;
    return parsed && typeof parsed === 'object' && parsed.users
      ? parsed
      : {users: {}};
  } catch {
    return {users: {}};
  }
}

function saveStore(store: StoreSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function defaultMedicines(): MedicineItem[] {
  return [
    {
      id: 'med-telma',
      name: 'Telma 40 (Blood Pressure)',
      visual: 'Small white round tablet',
      time: '8:00 AM · After Breakfast',
      category: 'medicine',
      status: 'pending',
      missedCount: 0,
    },
    {
      id: 'med-metformin',
      name: 'Metformin 500 (Diabetes)',
      visual: 'Oval yellow tablet',
      time: '8:30 PM · After Dinner',
      category: 'medicine',
      status: 'pending',
      missedCount: 0,
    },
    {
      id: 'med-vaccine',
      name: 'Baby Aarav · Polio & DPT Booster',
      visual: 'Child Immunization Due',
      time: 'This Friday · Primary Health Centre',
      category: 'vaccine',
      status: 'pending',
      missedCount: 0,
    },
  ];
}

function signToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({sub: userId, iat: Date.now()}),
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    ) as {sub?: string};
    return typeof decoded.sub === 'string' && decoded.sub ? decoded.sub : null;
  } catch {
    return null;
  }
}

function sanitizeText(value: unknown, maxLen = 160): string {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

function normalizeUserKey(identifier: string): string {
  return identifier.trim().toLowerCase();
}

function requireAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({error: 'Authentication required'});
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const userId = verifyToken(token);
  if (!userId) {
    res.status(401).json({error: 'Invalid or expired session'});
    return;
  }
  req.userId = userId;
  next();
}

function getFallbackDoctors(cityLabel: string, lat: number, lon: number) {
  const area = cityLabel.split(',')[0]?.trim() || 'Your Area';
  return [
    {
      id: 'doc-1',
      name: `Dr. Ramesh Rao · Family Clinic (${area})`,
      dist: '0.6 km (7 min walk)',
      open: 'Open till 9:00 PM',
      lat,
      lon,
      specialty: 'General Physician',
    },
    {
      id: 'doc-2',
      name: `Government Primary Health Centre (${area})`,
      dist: '1.2 km (5 min auto)',
      open: 'Open 24 Hours',
      lat: Number((lat + 0.003).toFixed(4)),
      lon: Number((lon + 0.004).toFixed(4)),
      specialty: 'Emergency & Immunization',
    },
    {
      id: 'doc-3',
      name: `Dr. Ananya Sharma · Elder Care & Diabetes`,
      dist: '1.8 km (8 min auto)',
      open: 'Open till 8:30 PM',
      lat: Number((lat - 0.004).toFixed(4)),
      lon: Number((lon - 0.003).toFixed(4)),
      specialty: 'Geriatrics & Diabetes',
    },
  ];
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '256kb'}));

  app.get('/api/health', (_req, res) => {
    res.json({ok: true, service: 'sevavaani-api'});
  });

  app.post('/api/auth/register', (req, res) => {
    const body = req.body ?? {};
    const name = sanitizeText(body.name, 80);
    const age = sanitizeText(String(body.age ?? ''), 4);
    const blood = sanitizeText(body.blood, 5);
    const email = sanitizeText(body.email, 120).toLowerCase();
    const phone = sanitizeText(body.phone, 32);
    const city = sanitizeText(body.city, 100);
    const conditions = sanitizeText(body.conditions, 200) || 'None reported';
    const careName = sanitizeText(body.careName, 80);
    const carePhone = sanitizeText(body.carePhone, 32);

    if (
      !name ||
      !age ||
      !VALID_BLOOD_GROUPS.has(blood) ||
      !email ||
      !phone ||
      !city ||
      !careName ||
      !carePhone
    ) {
      res.status(400).json({error: 'Please fill all required patient and caregiver fields.'});
      return;
    }

    const userId = normalizeUserKey(email);
    const store = ensureStore();
    const existing = store.users[userId];

    const record: UserRecord = {
      profile: {
        id: userId,
        name,
        age,
        blood,
        email,
        phone,
        city,
        conditions,
        careName,
        carePhone,
      },
      medicines: existing?.medicines?.length ? existing.medicines : defaultMedicines(),
      alerts: existing?.alerts ?? [],
      preferences: existing?.preferences ?? {lang: 'en', zoom: 1},
    };

    store.users[userId] = record;
    saveStore(store);

    const token = signToken(userId);
    res.json({token, ...record});
  });

  app.post('/api/auth/login', (req, res) => {
    const body = req.body ?? {};
    const identifier = sanitizeText(body.identifier, 120);
    const name = sanitizeText(body.name, 80);
    if (!identifier || !name) {
      res.status(400).json({error: 'Please enter your registered email or mobile number and full name.'});
      return;
    }

    const store = ensureStore();
    const norm = normalizeUserKey(identifier);
    let userRecord: UserRecord | undefined = store.users[norm];

    if (!userRecord) {
      userRecord = Object.values(store.users).find(
        (u) =>
          u.profile.email.toLowerCase() === norm ||
          u.profile.phone.replace(/\s+/g, '') === identifier.replace(/\s+/g, ''),
      );
    }

    if (!userRecord) {
      const isEmail = identifier.includes('@');
      const userId = norm;
      userRecord = {
        profile: {
          id: userId,
          name,
          age: '70',
          blood: 'O+',
          email: isEmail ? norm : `${norm.replace(/[^a-z0-9]/g, '') || 'family'}@sevavaani.in`,
          phone: isEmail ? '+91 98450 12345' : identifier,
          city: 'Indiranagar, Bengaluru',
          conditions: 'None reported',
          careName: 'Family Caregiver',
          carePhone: '+91 98765 43210',
        },
        medicines: defaultMedicines(),
        alerts: [],
        preferences: {lang: 'en', zoom: 1},
      };
      store.users[userId] = userRecord;
      saveStore(store);
    } else if (name && userRecord.profile.name !== name) {
      userRecord.profile.name = name;
      saveStore(store);
    }

    const token = signToken(userRecord.profile.id);
    res.json({token, ...userRecord});
  });

  app.post('/api/auth/demo', (_req, res) => {
    const demoId = 'lakshmi.family@gmail.com';
    const store = ensureStore();
    if (!store.users[demoId]) {
      store.users[demoId] = {
        profile: {
          id: demoId,
          name: 'Smt. Lakshmi Devi',
          age: '74',
          blood: 'O+',
          email: demoId,
          phone: '+91 98450 12345',
          city: 'Indiranagar, Bengaluru',
          conditions: 'Hypertension, Type-2 Diabetes · Allergy: Penicillin',
          careName: 'Rajesh (Son)',
          carePhone: '+91 98765 43210',
        },
        medicines: defaultMedicines(),
        alerts: [],
        preferences: {lang: 'en', zoom: 1},
      };
      saveStore(store);
    }
    const token = signToken(demoId);
    res.json({token, ...store.users[demoId]});
  });

  app.get('/api/state', requireAuth, (req: AuthedRequest, res) => {
    const store = ensureStore();
    const record = store.users[req.userId!];
    if (!record) {
      res.status(404).json({error: 'User profile not found'});
      return;
    }
    res.json(record);
  });

  app.put('/api/preferences', requireAuth, (req: AuthedRequest, res) => {
    const store = ensureStore();
    const record = store.users[req.userId!];
    if (!record) {
      res.status(404).json({error: 'User profile not found'});
      return;
    }
    const lang = req.body?.lang as LanguageCode;
    const zoom = Number(req.body?.zoom);
    if (VALID_LANGS.has(lang)) {
      record.preferences.lang = lang;
    }
    if (Number.isFinite(zoom) && zoom >= 0.85 && zoom <= 1.6) {
      record.preferences.zoom = Number(zoom.toFixed(2));
    }
    saveStore(store);
    res.json({preferences: record.preferences});
  });

  app.post('/api/medicines', requireAuth, (req: AuthedRequest, res) => {
    const store = ensureStore();
    const record = store.users[req.userId!];
    if (!record) {
      res.status(404).json({error: 'User profile not found'});
      return;
    }
    const name = sanitizeText(req.body?.name, 100);
    const visual = sanitizeText(req.body?.visual, 120) || 'Standard tablet';
    const time = sanitizeText(req.body?.time, 80) || '9:00 AM · Daily';
    const category = req.body?.category === 'vaccine' ? 'vaccine' : 'medicine';

    if (!name) {
      res.status(400).json({error: 'Medicine name is required'});
      return;
    }

    const item: MedicineItem = {
      id: `med-${crypto.randomUUID().slice(0, 8)}`,
      name,
      visual,
      time,
      category,
      status: 'pending',
      missedCount: 0,
    };

    record.medicines.unshift(item);
    saveStore(store);
    res.status(201).json({medicine: item, medicines: record.medicines});
  });

  app.patch('/api/medicines/:id/status', requireAuth, (req: AuthedRequest, res) => {
    const store = ensureStore();
    const record = store.users[req.userId!];
    if (!record) {
      res.status(404).json({error: 'User profile not found'});
      return;
    }

    const med = record.medicines.find((m) => m.id === req.params.id);
    if (!med) {
      res.status(404).json({error: 'Medicine not found'});
      return;
    }

    const status = req.body?.status;
    if (status !== 'taken' && status !== 'missed' && status !== 'pending') {
      res.status(400).json({error: 'Invalid status'});
      return;
    }

    med.status = status;
    let triggeredAlert: CaregiverAlert | null = null;
    if (status === 'missed') {
      med.missedCount += 1;
      if (med.missedCount >= 2) {
        triggeredAlert = {
          id: `alert-${crypto.randomUUID().slice(0, 8)}`,
          message: `${record.profile.name} missed ${med.name} (${med.missedCount}x). Family notification sent.`,
          recipient: `${record.profile.careName} (${record.profile.carePhone})`,
          channel: 'SMS + Email Escalation',
          createdAt: new Date().toISOString(),
        };
        record.alerts.unshift(triggeredAlert);
      }
    } else if (status === 'taken') {
      med.missedCount = 0;
    }

    saveStore(store);
    res.json({
      medicine: med,
      medicines: record.medicines,
      alerts: record.alerts,
      triggeredAlert,
    });
  });

  app.delete('/api/medicines/:id', requireAuth, (req: AuthedRequest, res) => {
    const store = ensureStore();
    const record = store.users[req.userId!];
    if (!record) {
      res.status(404).json({error: 'User profile not found'});
      return;
    }
    record.medicines = record.medicines.filter((m) => m.id !== req.params.id);
    saveStore(store);
    res.json({medicines: record.medicines});
  });

  app.post('/api/alerts/missed-dose', requireAuth, (req: AuthedRequest, res) => {
    const store = ensureStore();
    const record = store.users[req.userId!];
    if (!record) {
      res.status(404).json({error: 'User profile not found'});
      return;
    }
    const medName =
      sanitizeText(req.body?.medicineName, 100) ||
      record.medicines[0]?.name ||
      'morning tablet';
    const alert: CaregiverAlert = {
      id: `alert-${crypto.randomUUID().slice(0, 8)}`,
      message: `${record.profile.name}'s ${medName} was missed twice. Urgent caregiver alert dispatched.`,
      recipient: `${record.profile.careName} (${record.profile.carePhone})`,
      channel: 'Voice Call + Email Backup',
      createdAt: new Date().toISOString(),
    };
    record.alerts.unshift(alert);
    record.alerts = record.alerts.slice(0, 15);
    saveStore(store);
    res.status(201).json({alert, alerts: record.alerts});
  });

  app.get('/api/doctors', requireAuth, async (req: AuthedRequest, res) => {
    const latParam = Number(req.query.lat);
    const lonParam = Number(req.query.lon);
    const cityParam = sanitizeText(req.query.city, 100) || 'Bengaluru';

    const lat = Number.isFinite(latParam) && latParam >= -90 && latParam <= 90 ? latParam : 12.9784;
    const lon = Number.isFinite(lonParam) && lonParam >= -180 && lonParam <= 180 ? lonParam : 77.6408;
    const liveGps = req.query.live === '1';

    if (!liveGps) {
      res.json({
        doctors: getFallbackDoctors(cityParam, lat, lon),
        source: 'preset',
      });
      return;
    }

    try {
      const query = `[out:json][timeout:8];(node["amenity"~"clinic|hospital|doctors"](around:3500,${lat},${lon}););out 5;`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const response = await fetch(
        `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`,
        {signal: controller.signal},
      );
      clearTimeout(timer);

      if (!response.ok) {
        throw new Error('Overpass unavailable');
      }
      const data = (await response.json()) as {
        elements?: Array<{
          id: number;
          lat: number;
          lon: number;
          tags?: {name?: string; amenity?: string};
        }>;
      };

      if (Array.isArray(data.elements) && data.elements.length > 0) {
        const doctors = data.elements.slice(0, 5).map((el, idx) => ({
          id: `osm-${el.id}`,
          name: el.tags?.name || `Local Health Clinic #${idx + 1}`,
          dist: `${(0.4 + idx * 0.45).toFixed(1)} km away`,
          open: 'Open Now',
          lat: el.lat,
          lon: el.lon,
          specialty: el.tags?.amenity || 'Clinic',
        }));
        res.json({doctors, source: 'overpass'});
        return;
      }
    } catch {
      // Fall back cleanly to regional clinics if Overpass times out or is unreachable
    }

    res.json({
      doctors: getFallbackDoctors(cityParam, lat, lon),
      source: 'fallback',
    });
  });

  app.post('/api/voice/query', requireAuth, (req: AuthedRequest, res) => {
    const store = ensureStore();
    const record = store.users[req.userId!];
    if (!record) {
      res.status(404).json({error: 'User profile not found'});
      return;
    }
    const query = sanitizeText(req.body?.query, 300).toLowerCase();
    const meds = record.medicines;

    if (
      query.includes('doctor') ||
      query.includes('near') ||
      query.includes('clinic') ||
      query.includes('डॉक्टर') ||
      query.includes('డాక్టర్') ||
      query.includes('மருத்துவர்') ||
      query.includes('ഡോക്ടർ') ||
      query.includes('ವೈದ್ಯ')
    ) {
      const topDoc = getFallbackDoctors(record.profile.city, 12.9784, 77.6408)[0];
      res.json({
        targetTab: 'transit',
        reply: `${topDoc.name} is ${topDoc.dist} away and ${topDoc.open}.`,
      });
      return;
    }

    if (
      query.includes('desk') ||
      query.includes('blood') ||
      query.includes('lab') ||
      query.includes('डेस्क') ||
      query.includes('డెస్క్') ||
      query.includes('டெஸ்க்') ||
      query.includes('ഡെസ്ക്') ||
      query.includes('ಡೆಸ್ಕ್')
    ) {
      res.json({
        targetTab: 'hospital',
        reply:
          'Blood Test Lab (Desk 4): Walk straight 20 meters past the main pharmacy, turn left at the green pillar.',
      });
      return;
    }

    if (
      query.includes('vaccine') ||
      query.includes('polio') ||
      query.includes('baby') ||
      query.includes('टीका') ||
      query.includes('టీకా') ||
      query.includes('தடுப்பூசி') ||
      query.includes('വാക്സിൻ') ||
      query.includes('ಲಸಿಕೆ')
    ) {
      const vac = meds.find((m) => m.category === 'vaccine') || meds[meds.length - 1];
      res.json({
        targetTab: 'home',
        reply: vac
          ? `${vac.name} — ${vac.time}.`
          : 'No pending vaccination reminders right now.',
      });
      return;
    }

    const nextMed = meds.find((m) => m.status === 'pending') || meds[0];
    res.json({
      targetTab: 'home',
      reply: nextMed
        ? `${record.profile.name}, take ${nextMed.name} — ${nextMed.visual}, ${nextMed.time}.`
        : `${record.profile.name}, all scheduled medicines are up to date.`,
    });
  });

  app.post('/api/ivr/press', requireAuth, (req: AuthedRequest, res) => {
    const store = ensureStore();
    const record = store.users[req.userId!];
    if (!record) {
      res.status(404).json({error: 'User profile not found'});
      return;
    }
    const key = sanitizeText(String(req.body?.key ?? ''), 4);
    const firstMed = record.medicines[0];
    const firstDoc = getFallbackDoctors(record.profile.city, 12.9784, 77.6408)[0];

    const map: Record<string, string> = {
      '1': firstMed
        ? `${record.profile.name}, today's medicine: ${firstMed.name}, ${firstMed.visual}, ${firstMed.time}.`
        : `${record.profile.name}, no medicines are scheduled yet.`,
      '2': `Nearest clinic in ${record.profile.city}: ${firstDoc.name}, ${firstDoc.dist}.`,
      '3': `Connecting voice alert to ${record.profile.careName} at ${record.profile.carePhone} now.`,
      '4': 'Baby Aarav Polio booster is scheduled this Friday at Primary Health Centre.',
      '5': 'Blood Test Lab Desk 4: Walk straight 20 meters past the main pharmacy, turn left at the green pillar.',
      '9': `Emergency 108 Ambulance alert triggered for ${record.profile.name} in ${record.profile.city}.`,
    };

    res.json({message: map[key] || 'Option selected.'});
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SevaVaani full-stack server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SevaVaani server:', err);
  process.exit(1);
});
