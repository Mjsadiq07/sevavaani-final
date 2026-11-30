import base64
import hashlib
import hmac
import json
import os
import secrets
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Literal, Optional
from urllib.parse import quote

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

LanguageCode = Literal["en", "hi", "te", "ta", "ml", "kn"]
DoseStatus = Literal["pending", "taken", "missed"]
VALID_BLOOD_GROUPS = {"O+", "O-", "A+", "A-", "B+", "B-", "AB+", "AB-"}

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
DATA_FILE = DATA_DIR / "sevavaani_store.json"
SESSION_SECRET = os.environ.get("SESSION_SECRET") or secrets.token_hex(32)


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    age: str = Field(..., min_length=1, max_length=4)
    blood: str = Field(..., min_length=2, max_length=5)
    email: str = Field(..., min_length=3, max_length=120)
    phone: str = Field(..., min_length=5, max_length=32)
    city: str = Field(..., min_length=2, max_length=100)
    conditions: Optional[str] = Field(default="None reported", max_length=200)
    careName: str = Field(..., min_length=1, max_length=80)
    carePhone: str = Field(..., min_length=5, max_length=32)


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=3, max_length=120)
    name: str = Field(..., min_length=1, max_length=80)


class PreferencesRequest(BaseModel):
    lang: Optional[LanguageCode] = None
    zoom: Optional[float] = Field(default=None, ge=0.85, le=1.6)


class MedicineCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    visual: Optional[str] = Field(default="Standard tablet", max_length=120)
    time: Optional[str] = Field(default="9:00 AM · Daily", max_length=80)
    category: Literal["medicine", "vaccine"] = "medicine"


class MedicineStatusRequest(BaseModel):
    status: DoseStatus


class MissedAlertRequest(BaseModel):
    medicineName: Optional[str] = Field(default=None, max_length=100)


class VoiceQueryRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=300)


class IvrPressRequest(BaseModel):
    key: str = Field(..., min_length=1, max_length=4)


def ensure_store() -> Dict[str, dict]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not DATA_FILE.exists():
        initial = {"users": {}}
        DATA_FILE.write_text(json.dumps(initial, indent=2), encoding="utf-8")
        return initial
    try:
        data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) and "users" in data else {"users": {}}
    except Exception:
        return {"users": {}}


def save_store(store: Dict[str, dict]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    tmp_file = DATA_DIR / "sevavaani_store.json.tmp"
    tmp_file.write_text(json.dumps(store, indent=2), encoding="utf-8")
    tmp_file.replace(DATA_FILE)


def default_medicines() -> List[dict]:
    return [
        {
            "id": "med-telma",
            "name": "Telma 40 (Blood Pressure)",
            "visual": "Small white round tablet",
            "time": "8:00 AM · After Breakfast",
            "category": "medicine",
            "status": "pending",
            "missedCount": 0,
        },
        {
            "id": "med-metformin",
            "name": "Metformin 500 (Diabetes)",
            "visual": "Oval yellow tablet",
            "time": "8:30 PM · After Dinner",
            "category": "medicine",
            "status": "pending",
            "missedCount": 0,
        },
        {
            "id": "med-vaccine",
            "name": "Baby Aarav · Polio & DPT Booster",
            "visual": "Child Immunization Due",
            "time": "This Friday · Primary Health Centre",
            "category": "vaccine",
            "status": "pending",
            "missedCount": 0,
        },
    ]


def sign_token(user_id: str) -> str:
    payload_bytes = json.dumps(
        {"sub": user_id, "iat": int(datetime.now(timezone.utc).timestamp() * 1000)}
    ).encode("utf-8")
    payload = base64.urlsafe_b64encode(payload_bytes).rstrip(b"=").decode("ascii")
    sig = base64.urlsafe_b64encode(
        hmac.new(SESSION_SECRET.encode("utf-8"), payload.encode("ascii"), hashlib.sha256).digest()
    ).rstrip(b"=").decode("ascii")
    return f"{payload}.{sig}"


def verify_token(token: str) -> Optional[str]:
    parts = token.split(".")
    if len(parts) != 2:
        return None
    payload, sig = parts
    expected = base64.urlsafe_b64encode(
        hmac.new(SESSION_SECRET.encode("utf-8"), payload.encode("ascii"), hashlib.sha256).digest()
    ).rstrip(b"=").decode("ascii")
    if not hmac.compare_digest(sig, expected):
        return None
    try:
        padded = payload + "=" * (-len(payload) % 4)
        decoded = json.loads(base64.urlsafe_b64decode(padded).decode("utf-8"))
        sub = decoded.get("sub")
        return sub if isinstance(sub, str) and sub else None
    except Exception:
        return None


def get_current_user_id(authorization: Optional[str] = Header(default=None)) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication required")
    token = authorization[len("Bearer "):].strip()
    user_id = verify_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    return user_id


def fallback_doctors(city: str, lat: float, lon: float) -> List[dict]:
    area = city.split(",")[0].strip() if city else "Your Area"
    return [
        {
            "id": "doc-1",
            "name": f"Dr. Ramesh Rao · Family Clinic ({area})",
            "dist": "0.6 km (7 min walk)",
            "open": "Open till 9:00 PM",
            "lat": lat,
            "lon": lon,
            "specialty": "General Physician",
        },
        {
            "id": "doc-2",
            "name": f"Government Primary Health Centre ({area})",
            "dist": "1.2 km (5 min auto)",
            "open": "Open 24 Hours",
            "lat": round(lat + 0.003, 4),
            "lon": round(lon + 0.004, 4),
            "specialty": "Emergency & Immunization",
        },
        {
            "id": "doc-3",
            "name": "Dr. Ananya Sharma · Elder Care & Diabetes",
            "dist": "1.8 km (8 min auto)",
            "open": "Open till 8:30 PM",
            "lat": round(lat - 0.004, 4),
            "lon": round(lon - 0.003, 4),
            "specialty": "Geriatrics & Diabetes",
        },
    ]


app = FastAPI(title="SevaVaani API", version="1.0.0")

allowed_origins = os.environ.get("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in allowed_origins if o.strip()],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/api/health")
def health():
    return {"ok": True, "service": "sevavaani-fastapi"}


@app.post("/api/auth/register")
def register(payload: RegisterRequest):
    if payload.blood not in VALID_BLOOD_GROUPS:
        raise HTTPException(status_code=400, detail="Invalid blood group")

    user_id = payload.email.strip().lower()
    store = ensure_store()
    existing = store["users"].get(user_id, {})

    record = {
        "profile": {
            "id": user_id,
            "name": payload.name.strip(),
            "age": payload.age.strip(),
            "blood": payload.blood,
            "email": user_id,
            "phone": payload.phone.strip(),
            "city": payload.city.strip(),
            "conditions": (payload.conditions or "None reported").strip() or "None reported",
            "careName": payload.careName.strip(),
            "carePhone": payload.carePhone.strip(),
        },
        "medicines": existing.get("medicines") or default_medicines(),
        "alerts": existing.get("alerts") or [],
        "preferences": existing.get("preferences") or {"lang": "en", "zoom": 1},
    }
    store["users"][user_id] = record
    save_store(store)
    return {"token": sign_token(user_id), **record}


@app.post("/api/auth/login")
def login(payload: LoginRequest):
    store = ensure_store()
    norm = payload.identifier.strip().lower()
    record = store["users"].get(norm)
    if not record:
        clean_phone = payload.identifier.replace(" ", "")
        for candidate in store["users"].values():
            prof = candidate["profile"]
            if prof["email"].lower() == norm or prof["phone"].replace(" ", "") == clean_phone:
                record = candidate
                break

    if not record:
        is_email = "@" in payload.identifier
        user_id = norm
        record = {
            "profile": {
                "id": user_id,
                "name": payload.name.strip(),
                "age": "70",
                "blood": "O+",
                "email": norm if is_email else "family@sevavaani.in",
                "phone": "+91 98450 12345" if is_email else payload.identifier.strip(),
                "city": "Indiranagar, Bengaluru",
                "conditions": "None reported",
                "careName": "Family Caregiver",
                "carePhone": "+91 98765 43210",
            },
            "medicines": default_medicines(),
            "alerts": [],
            "preferences": {"lang": "en", "zoom": 1},
        }
        store["users"][user_id] = record
    else:
        record["profile"]["name"] = payload.name.strip()
    save_store(store)
    return {"token": sign_token(record["profile"]["id"]), **record}


@app.post("/api/auth/demo")
def demo_login():
    demo_id = "lakshmi.family@gmail.com"
    store = ensure_store()
    if demo_id not in store["users"]:
        store["users"][demo_id] = {
            "profile": {
                "id": demo_id,
                "name": "Smt. Lakshmi Devi",
                "age": "74",
                "blood": "O+",
                "email": demo_id,
                "phone": "+91 98450 12345",
                "city": "Indiranagar, Bengaluru",
                "conditions": "Hypertension, Type-2 Diabetes · Allergy: Penicillin",
                "careName": "Rajesh (Son)",
                "carePhone": "+91 98765 43210",
            },
            "medicines": default_medicines(),
            "alerts": [],
            "preferences": {"lang": "en", "zoom": 1},
        }
        save_store(store)
    return {"token": sign_token(demo_id), **store["users"][demo_id]}


@app.get("/api/state")
def get_state(user_id: str = Depends(get_current_user_id)):
    store = ensure_store()
    record = store["users"].get(user_id)
    if not record:
        raise HTTPException(status_code=404, detail="User profile not found")
    return record


@app.put("/api/preferences")
def update_preferences(payload: PreferencesRequest, user_id: str = Depends(get_current_user_id)):
    store = ensure_store()
    record = store["users"].get(user_id)
    if not record:
        raise HTTPException(status_code=404, detail="User profile not found")
    if payload.lang is not None:
        record["preferences"]["lang"] = payload.lang
    if payload.zoom is not None:
        record["preferences"]["zoom"] = round(payload.zoom, 2)
    save_store(store)
    return {"preferences": record["preferences"]}


@app.post("/api/medicines", status_code=201)
def add_medicine(payload: MedicineCreateRequest, user_id: str = Depends(get_current_user_id)):
    store = ensure_store()
    record = store["users"].get(user_id)
    if not record:
        raise HTTPException(status_code=404, detail="User profile not found")
    item = {
        "id": f"med-{uuid.uuid4().hex[:8]}",
        "name": payload.name.strip(),
        "visual": (payload.visual or "Standard tablet").strip() or "Standard tablet",
        "time": (payload.time or "9:00 AM · Daily").strip() or "9:00 AM · Daily",
        "category": payload.category,
        "status": "pending",
        "missedCount": 0,
    }
    record["medicines"].insert(0, item)
    save_store(store)
    return {"medicine": item, "medicines": record["medicines"]}


@app.patch("/api/medicines/{med_id}/status")
def update_medicine_status(
    med_id: str, payload: MedicineStatusRequest, user_id: str = Depends(get_current_user_id)
):
    store = ensure_store()
    record = store["users"].get(user_id)
    if not record:
        raise HTTPException(status_code=404, detail="User profile not found")
    med = next((m for m in record["medicines"] if m["id"] == med_id), None)
    if not med:
        raise HTTPException(status_code=404, detail="Medicine not found")

    med["status"] = payload.status
    triggered_alert = None
    if payload.status == "missed":
        med["missedCount"] = med.get("missedCount", 0) + 1
        if med["missedCount"] >= 2:
            triggered_alert = {
                "id": f"alert-{uuid.uuid4().hex[:8]}",
                "message": f"{record['profile']['name']} missed {med['name']} ({med['missedCount']}x). Family notification sent.",
                "recipient": f"{record['profile']['careName']} ({record['profile']['carePhone']})",
                "channel": "SMS + Email Escalation",
                "createdAt": datetime.now(timezone.utc).isoformat(),
            }
            record["alerts"].insert(0, triggered_alert)
    elif payload.status == "taken":
        med["missedCount"] = 0

    save_store(store)
    return {
        "medicine": med,
        "medicines": record["medicines"],
        "alerts": record["alerts"],
        "triggeredAlert": triggered_alert,
    }


@app.delete("/api/medicines/{med_id}")
def delete_medicine(med_id: str, user_id: str = Depends(get_current_user_id)):
    store = ensure_store()
    record = store["users"].get(user_id)
    if not record:
        raise HTTPException(status_code=404, detail="User profile not found")
    record["medicines"] = [m for m in record["medicines"] if m["id"] != med_id]
    save_store(store)
    return {"medicines": record["medicines"]}


@app.post("/api/alerts/missed-dose", status_code=201)
def create_missed_alert(payload: MissedAlertRequest, user_id: str = Depends(get_current_user_id)):
    store = ensure_store()
    record = store["users"].get(user_id)
    if not record:
        raise HTTPException(status_code=404, detail="User profile not found")
    med_name = payload.medicineName or (record["medicines"][0]["name"] if record["medicines"] else "morning tablet")
    alert = {
        "id": f"alert-{uuid.uuid4().hex[:8]}",
        "message": f"{record['profile']['name']}'s {med_name} was missed twice. Urgent caregiver alert dispatched.",
        "recipient": f"{record['profile']['careName']} ({record['profile']['carePhone']})",
        "channel": "Voice Call + Email Backup",
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }
    record["alerts"].insert(0, alert)
    record["alerts"] = record["alerts"][:15]
    save_store(store)
    return {"alert": alert, "alerts": record["alerts"]}


@app.get("/api/doctors")
async def get_doctors(
    lat: float = Query(default=12.9784, ge=-90, le=90),
    lon: float = Query(default=77.6408, ge=-180, le=180),
    city: str = Query(default="Bengaluru", max_length=100),
    live: str = Query(default="0"),
    _user_id: str = Depends(get_current_user_id),
):
    if live != "1":
        return {"doctors": fallback_doctors(city, lat, lon), "source": "preset"}

    overpass_query = f'[out:json][timeout:8];(node["amenity"~"clinic|hospital|doctors"](around:3500,{lat},{lon}););out 5;'
    try:
        async with httpx.AsyncClient(timeout=7.0) as client:
            resp = await client.get(
                f"https://overpass-api.de/api/interpreter?data={quote(overpass_query)}"
            )
            resp.raise_for_status()
            elements = resp.json().get("elements", [])
            if elements:
                doctors = [
                    {
                        "id": f"osm-{el['id']}",
                        "name": (el.get("tags") or {}).get("name") or f"Local Health Clinic #{idx + 1}",
                        "dist": f"{0.4 + idx * 0.45:.1f} km away",
                        "open": "Open Now",
                        "lat": el["lat"],
                        "lon": el["lon"],
                        "specialty": (el.get("tags") or {}).get("amenity") or "Clinic",
                    }
                    for idx, el in enumerate(elements[:5])
                ]
                return {"doctors": doctors, "source": "overpass"}
    except Exception:
        pass

    return {"doctors": fallback_doctors(city, lat, lon), "source": "fallback"}


@app.post("/api/voice/query")
def voice_query(payload: VoiceQueryRequest, user_id: str = Depends(get_current_user_id)):
    store = ensure_store()
    record = store["users"].get(user_id)
    if not record:
        raise HTTPException(status_code=404, detail="User profile not found")

    q = payload.query.lower()
    meds = record["medicines"]
    if any(k in q for k in ("doctor", "near", "clinic", "डॉक्टर", "డాక్టర్", "மருத்துவர்", "ഡോക്ടർ", "ವೈದ್ಯ")):
        top_doc = fallback_doctors(record["profile"]["city"], 12.9784, 77.6408)[0]
        return {"targetTab": "transit", "reply": f"{top_doc['name']} is {top_doc['dist']} away and {top_doc['open']}."}

    if any(k in q for k in ("desk", "blood", "lab", "डेस्क", "డెస్క్", "டெஸ்க்", "ഡെസ്ക്", "ಡೆಸ್ಕ್")):
        return {
            "targetTab": "hospital",
            "reply": "Blood Test Lab (Desk 4): Walk straight 20 meters past the main pharmacy, turn left at the green pillar.",
        }

    if any(k in q for k in ("vaccine", "polio", "baby", "टीका", "టీకా", "தடுப்பூசி", "വാക്സിൻ", "ಲಸಿಕೆ")):
        vac = next((m for m in meds if m["category"] == "vaccine"), meds[-1] if meds else None)
        return {
            "targetTab": "home",
            "reply": f"{vac['name']} — {vac['time']}." if vac else "No pending vaccination reminders right now.",
        }

    next_med = next((m for m in meds if m["status"] == "pending"), meds[0] if meds else None)
    return {
        "targetTab": "home",
        "reply": (
            f"{record['profile']['name']}, take {next_med['name']} — {next_med['visual']}, {next_med['time']}."
            if next_med
            else f"{record['profile']['name']}, all scheduled medicines are up to date."
        ),
    }


@app.post("/api/ivr/press")
def ivr_press(payload: IvrPressRequest, user_id: str = Depends(get_current_user_id)):
    store = ensure_store()
    record = store["users"].get(user_id)
    if not record:
        raise HTTPException(status_code=404, detail="User profile not found")
    first_med = record["medicines"][0] if record["medicines"] else None
    first_doc = fallback_doctors(record["profile"]["city"], 12.9784, 77.6408)[0]

    responses = {
        "1": f"{record['profile']['name']}, today's medicine: {first_med['name']}, {first_med['visual']}, {first_med['time']}." if first_med else "No medicines scheduled yet.",
        "2": f"Nearest clinic in {record['profile']['city']}: {first_doc['name']}, {first_doc['dist']}.",
        "3": f"Connecting voice alert to {record['profile']['careName']} at {record['profile']['carePhone']} now.",
        "4": "Baby Aarav Polio booster is scheduled this Friday at Primary Health Centre.",
        "5": "Blood Test Lab Desk 4: Walk straight 20 meters past the main pharmacy, turn left at the green pillar.",
        "9": f"Emergency 108 Ambulance alert triggered for {record['profile']['name']} in {record['profile']['city']}.",
    }
    return {"message": responses.get(payload.key, "Option selected.")}
