from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
import os
import threading
import time
from typing import Any, Dict, List, Optional, Tuple

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
import requests

app = FastAPI(title="EcoAlert AI - India Air Quality Monitor")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory="static"), name="static")


@app.get("/")
async def root():
    return FileResponse("static/index.html")


@app.get("/health")
async def health():
    return {"status": "ok", "regions": len(STATE_META)}


# All 28 States + 8 Union Territories matching static/india_states.geojson (ST_NM)
STATE_META: Dict[str, Dict[str, Any]] = {
    "Andhra Pradesh": {"lat": 15.9129, "lon": 79.7400, "code": "AP", "type": "State", "hub": "Amaravati"},
    "Arunachal Pradesh": {"lat": 28.2180, "lon": 94.7278, "code": "AR", "type": "State", "hub": "Itanagar"},
    "Assam": {"lat": 26.2006, "lon": 92.9376, "code": "AS", "type": "State", "hub": "Guwahati"},
    "Bihar": {"lat": 25.5941, "lon": 85.1376, "code": "BR", "type": "State", "hub": "Patna"},
    "Chhattisgarh": {"lat": 21.2514, "lon": 81.6296, "code": "CG", "type": "State", "hub": "Raipur"},
    "Goa": {"lat": 15.4909, "lon": 73.8278, "code": "GA", "type": "State", "hub": "Panaji"},
    "Gujarat": {"lat": 23.0225, "lon": 72.5714, "code": "GJ", "type": "State", "hub": "Ahmedabad"},
    "Haryana": {"lat": 29.0588, "lon": 76.0856, "code": "HR", "type": "State", "hub": "Rohtak"},
    "Himachal Pradesh": {"lat": 31.1048, "lon": 77.1734, "code": "HP", "type": "State", "hub": "Shimla"},
    "Jharkhand": {"lat": 23.3441, "lon": 85.3096, "code": "JH", "type": "State", "hub": "Ranchi"},
    "Karnataka": {"lat": 12.9716, "lon": 77.5946, "code": "KA", "type": "State", "hub": "Bengaluru"},
    "Kerala": {"lat": 10.0159, "lon": 76.3419, "code": "KL", "type": "State", "hub": "Kochi"},
    "Madhya Pradesh": {"lat": 23.2599, "lon": 77.4126, "code": "MP", "type": "State", "hub": "Bhopal"},
    "Maharashtra": {"lat": 19.0760, "lon": 72.8777, "code": "MH", "type": "State", "hub": "Mumbai"},
    "Manipur": {"lat": 24.8170, "lon": 93.9368, "code": "MN", "type": "State", "hub": "Imphal"},
    "Meghalaya": {"lat": 25.5788, "lon": 91.8933, "code": "ML", "type": "State", "hub": "Shillong"},
    "Mizoram": {"lat": 23.7271, "lon": 92.7176, "code": "MZ", "type": "State", "hub": "Aizawl"},
    "Nagaland": {"lat": 25.6751, "lon": 94.1086, "code": "NL", "type": "State", "hub": "Kohima"},
    "Odisha": {"lat": 20.2961, "lon": 85.8245, "code": "OD", "type": "State", "hub": "Bhubaneswar"},
    "Punjab": {"lat": 30.9010, "lon": 75.8573, "code": "PB", "type": "State", "hub": "Ludhiana"},
    "Rajasthan": {"lat": 26.9124, "lon": 75.7873, "code": "RJ", "type": "State", "hub": "Jaipur"},
    "Sikkim": {"lat": 27.3389, "lon": 88.6065, "code": "SK", "type": "State", "hub": "Gangtok"},
    "Tamil Nadu": {"lat": 13.0827, "lon": 80.2707, "code": "TN", "type": "State", "hub": "Chennai"},
    "Telangana": {"lat": 17.3850, "lon": 78.4867, "code": "TS", "type": "State", "hub": "Hyderabad"},
    "Tripura": {"lat": 23.8315, "lon": 91.2868, "code": "TR", "type": "State", "hub": "Agartala"},
    "Uttar Pradesh": {"lat": 26.8467, "lon": 80.9462, "code": "UP", "type": "State", "hub": "Lucknow"},
    "Uttarakhand": {"lat": 30.3165, "lon": 78.0322, "code": "UK", "type": "State", "hub": "Dehradun"},
    "West Bengal": {"lat": 22.5726, "lon": 88.3639, "code": "WB", "type": "State", "hub": "Kolkata"},
    "Andaman & Nicobar": {"lat": 11.6234, "lon": 92.7265, "code": "AN", "type": "Union Territory", "hub": "Port Blair"},
    "Chandigarh": {"lat": 30.7333, "lon": 76.7794, "code": "CH", "type": "Union Territory", "hub": "Chandigarh"},
    "Dadra and Nagar Haveli and Daman and Diu": {"lat": 20.3974, "lon": 72.8328, "code": "DN", "type": "Union Territory", "hub": "Daman"},
    "Delhi": {"lat": 28.6139, "lon": 77.2090, "code": "DL", "type": "Union Territory", "hub": "New Delhi"},
    "Jammu & Kashmir": {"lat": 34.0837, "lon": 74.7973, "code": "JK", "type": "Union Territory", "hub": "Srinagar"},
    "Ladakh": {"lat": 34.1526, "lon": 77.5771, "code": "LA", "type": "Union Territory", "hub": "Leh"},
    "Lakshadweep": {"lat": 10.5667, "lon": 72.6417, "code": "LD", "type": "Union Territory", "hub": "Kavaratti"},
    "Puducherry": {"lat": 11.9416, "lon": 79.8083, "code": "PY", "type": "Union Territory", "hub": "Puducherry"},
}

API_KEY = os.getenv("AQI_API_KEY", "8123ca84fc4359eac4d52b7342fadd43")
CACHE_TTL_SECONDS = 60

OWM_STATUS = {
    1: "Good",
    2: "Fair",
    3: "Moderate",
    4: "Poor",
    5: "Very Poor",
}

# CPCB Indian National Air Quality Index (NAQI) breakpoint tables
# Format: (C_low, C_high, I_low, I_high)
NAQI_BREAKPOINTS: Dict[str, List[Tuple[float, float, int, int]]] = {
    "PM2.5": [(0, 30, 0, 50), (30, 60, 51, 100), (60, 90, 101, 200), (90, 120, 201, 300), (120, 250, 301, 400), (250, 500, 401, 500)],
    "PM10": [(0, 50, 0, 50), (50, 100, 51, 100), (100, 250, 101, 200), (250, 350, 201, 300), (350, 430, 301, 400), (430, 600, 401, 500)],
    "NO2": [(0, 40, 0, 50), (40, 80, 51, 100), (80, 180, 101, 200), (180, 280, 201, 300), (280, 400, 301, 400), (400, 800, 401, 500)],
    "SO2": [(0, 40, 0, 50), (40, 80, 51, 100), (80, 380, 101, 200), (380, 800, 201, 300), (800, 1600, 301, 400), (1600, 2400, 401, 500)],
    "O3": [(0, 50, 0, 50), (50, 100, 51, 100), (100, 168, 101, 200), (168, 208, 201, 300), (208, 748, 301, 400), (748, 1000, 401, 500)],
    "CO": [(0, 1.0, 0, 50), (1.0, 2.0, 51, 100), (2.0, 10.0, 101, 200), (10.0, 17.0, 201, 300), (17.0, 34.0, 301, 400), (34.0, 50.0, 401, 500)],
    "NH3": [(0, 200, 0, 50), (200, 400, 51, 100), (400, 800, 101, 200), (800, 1200, 201, 300), (1200, 1800, 301, 400), (1800, 2400, 401, 500)],
}

_cache_lock = threading.Lock()
_cached_payload: Optional[Dict[str, Any]] = None
_cached_at: float = 0.0
_thread_local = threading.local()


def _get_session() -> requests.Session:
    if not hasattr(_thread_local, "session"):
        _thread_local.session = requests.Session()
    return _thread_local.session


def _sub_index(conc: float, breakpoints: List[Tuple[float, float, int, int]]) -> int:
    val = max(0.0, float(conc))
    for c_low, c_high, i_low, i_high in breakpoints:
        if val <= c_high:
            return round(((i_high - i_low) / (c_high - c_low)) * (val - c_low) + i_low)
    return 500


def compute_naqi(components: Dict[str, float]) -> Tuple[int, str, str]:
    """Compute estimated CPCB Indian NAQI (0-500), category, and dominant pollutant."""
    pollutant_values = {
        "PM2.5": components.get("pm2_5", 0.0),
        "PM10": components.get("pm10", 0.0),
        "NO2": components.get("no2", 0.0),
        "SO2": components.get("so2", 0.0),
        "O3": components.get("o3", 0.0),
        "CO": components.get("co", 0.0) / 1000.0,  # OWM gives CO in ug/m3; CPCB uses mg/m3
        "NH3": components.get("nh3", 0.0),
    }

    sub_scores = {
        name: _sub_index(val, NAQI_BREAKPOINTS[name])
        for name, val in pollutant_values.items()
    }
    dominant = max(sub_scores, key=sub_scores.get)
    naqi = sub_scores[dominant]

    if naqi <= 50:
        category = "Good"
    elif naqi <= 100:
        category = "Satisfactory"
    elif naqi <= 200:
        category = "Moderate"
    elif naqi <= 300:
        category = "Poor"
    elif naqi <= 400:
        category = "Very Poor"
    else:
        category = "Severe"

    return naqi, category, dominant


def _fetch_state(state: str, meta: Dict[str, Any]) -> Dict[str, Any]:
    lat = meta["lat"]
    lon = meta["lon"]
    url = (
        f"http://api.openweathermap.org/data/2.5/air_pollution"
        f"?lat={lat}&lon={lon}&appid={API_KEY}"
    )
    try:
        session = _get_session()
        resp = session.get(url, timeout=6)
        resp.raise_for_status()
        payload = resp.json()
        entry = payload["list"][0]
        aqi = int(entry["main"]["aqi"])
        comp = entry["components"]
        naqi, naqi_category, dominant = compute_naqi(comp)

        return {
            "state": state,
            "code": meta["code"],
            "type": meta["type"],
            "hub": meta["hub"],
            "lat": lat,
            "lon": lon,
            "aqi": aqi,
            "status": OWM_STATUS.get(aqi, "Unknown"),
            "naqi": naqi,
            "naqi_category": naqi_category,
            "dominant_pollutant": dominant,
            "pm2_5": round(float(comp.get("pm2_5", 0.0)), 2),
            "pm10": round(float(comp.get("pm10", 0.0)), 2),
            "no2": round(float(comp.get("no2", 0.0)), 2),
            "o3": round(float(comp.get("o3", 0.0)), 2),
            "so2": round(float(comp.get("so2", 0.0)), 2),
            "co": round(float(comp.get("co", 0.0)), 2),
            "nh3": round(float(comp.get("nh3", 0.0)), 2),
            "observed_at": entry.get("dt"),
        }
    except Exception as exc:
        return {
            "state": state,
            "code": meta["code"],
            "type": meta["type"],
            "hub": meta["hub"],
            "lat": lat,
            "lon": lon,
            "error": str(exc),
        }


def _build_summary(records: List[Dict[str, Any]]) -> Dict[str, Any]:
    valid = [r for r in records if "error" not in r]
    if not valid:
        return {
            "total_regions": len(records),
            "valid_regions": 0,
            "avg_naqi": None,
            "avg_owm_aqi": None,
            "avg_pm2_5": None,
            "cleanest": None,
            "most_polluted": None,
            "high_alert_count": 0,
            "category_counts": {},
        }

    avg_naqi = round(sum(r["naqi"] for r in valid) / len(valid))
    avg_owm = round(sum(r["aqi"] for r in valid) / len(valid), 2)
    avg_pm25 = round(sum(r["pm2_5"] for r in valid) / len(valid), 1)
    cleanest = min(valid, key=lambda r: (r["naqi"], r["pm2_5"]))
    most_polluted = max(valid, key=lambda r: (r["naqi"], r["pm2_5"]))
    high_alert_count = sum(1 for r in valid if r["naqi"] > 200)

    counts: Dict[str, int] = {}
    for r in valid:
        cat = r["naqi_category"]
        counts[cat] = counts.get(cat, 0) + 1

    return {
        "total_regions": len(records),
        "valid_regions": len(valid),
        "avg_naqi": avg_naqi,
        "avg_owm_aqi": avg_owm,
        "avg_pm2_5": avg_pm25,
        "cleanest": {"state": cleanest["state"], "naqi": cleanest["naqi"], "aqi": cleanest["aqi"], "pm2_5": cleanest["pm2_5"]},
        "most_polluted": {"state": most_polluted["state"], "naqi": most_polluted["naqi"], "aqi": most_polluted["aqi"], "pm2_5": most_polluted["pm2_5"]},
        "high_alert_count": high_alert_count,
        "category_counts": counts,
    }


@app.get("/get_data")
async def get_data(force: bool = Query(default=False, description="Bypass cache and fetch fresh readings")):
    global _cached_payload, _cached_at

    now = time.time()
    with _cache_lock:
        if not force and _cached_payload is not None and (now - _cached_at) < CACHE_TTL_SECONDS:
            return JSONResponse(content={**_cached_payload, "cached": True})

    ordered_states = list(STATE_META.keys())
    results_map: Dict[str, Dict[str, Any]] = {}

    with ThreadPoolExecutor(max_workers=12) as pool:
        future_map = {
            pool.submit(_fetch_state, state, STATE_META[state]): state
            for state in ordered_states
        }
        for future in as_completed(future_map):
            state = future_map[future]
            results_map[state] = future.result()

    results = [results_map[state] for state in ordered_states]
    summary = _build_summary(results)

    # If every single request failed and we have stale cache, serve stale cache with flag
    if summary["valid_regions"] == 0:
        with _cache_lock:
            if _cached_payload is not None:
                return JSONResponse(content={**_cached_payload, "cached": True, "stale": True})

    payload = {
        "data": results,
        "summary": summary,
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "cached": False,
    }

    if summary["valid_regions"] > 0:
        with _cache_lock:
            _cached_payload = payload
            _cached_at = time.time()

    return JSONResponse(content=payload)
