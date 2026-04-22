from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx
import sqlite3
from datetime import datetime
from typing import Optional
import os

app = FastAPI(
    title="CEP Route Estimator",
    description="API para calcular tempo estimado de viagem entre dois CEPs brasileiros",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

DB_PATH = os.getenv("DB_PATH", "routes.db")

# ─── Database ────────────────────────────────────────────────────────────────

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS consultas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            cep_a TEXT NOT NULL,
            cep_b TEXT NOT NULL,
            logradouro_a TEXT,
            logradouro_b TEXT,
            cidade_a TEXT,
            cidade_b TEXT,
            estado_a TEXT,
            estado_b TEXT,
            distancia_km REAL,
            tempo_estimado_min REAL,
            tempo_formatado TEXT,
            criado_em TEXT NOT NULL
        )
    """)
    conn.commit()
    conn.close()

init_db()

# ─── Models ───────────────────────────────────────────────────────────────────

class RouteRequest(BaseModel):
    cep_a: str
    cep_b: str

class RouteResponse(BaseModel):
    id: int
    cep_a: str
    cep_b: str
    logradouro_a: Optional[str]
    logradouro_b: Optional[str]
    cidade_a: Optional[str]
    cidade_b: Optional[str]
    estado_a: Optional[str]
    estado_b: Optional[str]
    distancia_km: Optional[float]
    tempo_estimado_min: Optional[float]
    tempo_formatado: Optional[str]
    criado_em: str

# ─── Helpers ──────────────────────────────────────────────────────────────────

def format_cep(cep: str) -> str:
    return cep.replace("-", "").replace(".", "").strip()

def format_duration(minutes: float) -> str:
    if minutes < 60:
        return f"{int(minutes)} min"
    hours = int(minutes // 60)
    mins = int(minutes % 60)
    return f"{hours}h {mins:02d}min"

async def fetch_viacep(cep: str) -> dict:
    cep_clean = format_cep(cep)
    if len(cep_clean) != 8 or not cep_clean.isdigit():
        raise HTTPException(status_code=400, detail=f"CEP inválido: {cep}")
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.get(f"https://viacep.com.br/ws/{cep_clean}/json/")
        r.raise_for_status()
        data = r.json()
    if data.get("erro"):
        raise HTTPException(status_code=404, detail=f"CEP não encontrado: {cep}")
    return data

async def geocode_cep(cep_data: dict) -> tuple[float, float]:
    """Geocode using Nominatim (OpenStreetMap) with the address from ViaCEP."""
    query_parts = []
    if cep_data.get("logradouro"):
        query_parts.append(cep_data["logradouro"])
    if cep_data.get("bairro"):
        query_parts.append(cep_data["bairro"])
    if cep_data.get("localidade"):
        query_parts.append(cep_data["localidade"])
    if cep_data.get("uf"):
        query_parts.append(cep_data["uf"])
    query_parts.append("Brasil")
    query = ", ".join(query_parts)

    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.get(
            "https://nominatim.openstreetmap.org/search",
            params={"q": query, "format": "json", "limit": 1, "countrycodes": "br"},
            headers={"User-Agent": "cep-route-estimator/1.0"}
        )
        r.raise_for_status()
        results = r.json()

    if not results:
        # fallback: search just by city+state
        query_fallback = f"{cep_data.get('localidade', '')}, {cep_data.get('uf', '')}, Brasil"
        async with httpx.AsyncClient(timeout=10) as client:
            r = await client.get(
                "https://nominatim.openstreetmap.org/search",
                params={"q": query_fallback, "format": "json", "limit": 1, "countrycodes": "br"},
                headers={"User-Agent": "cep-route-estimator/1.0"}
            )
            r.raise_for_status()
            results = r.json()

    if not results:
        raise HTTPException(status_code=422, detail=f"Não foi possível geocodificar o endereço: {query}")

    return float(results[0]["lat"]), float(results[0]["lon"])

async def calculate_route_osrm(lat_a: float, lon_a: float, lat_b: float, lon_b: float) -> dict:
    """Calculate route using public OSRM demo server."""
    url = (
        f"https://router.project-osrm.org/route/v1/driving/"
        f"{lon_a},{lat_a};{lon_b},{lat_b}"
        f"?overview=false&annotations=false"
    )
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.get(url, headers={"User-Agent": "cep-route-estimator/1.0"})
        r.raise_for_status()
        data = r.json()

    if data.get("code") != "Ok" or not data.get("routes"):
        raise HTTPException(status_code=422, detail="OSRM não conseguiu calcular a rota entre os pontos.")

    route = data["routes"][0]
    distance_km = route["distance"] / 1000
    duration_min = route["duration"] / 60
    return {"distancia_km": round(distance_km, 2), "tempo_estimado_min": round(duration_min, 1)}

# ─── Endpoints ────────────────────────────────────────────────────────────────

@app.post("/route", response_model=RouteResponse, summary="Calcular rota entre dois CEPs")
async def calculate_route(req: RouteRequest):
    """
    Recebe dois CEPs, consulta o ViaCEP, geocodifica os endereços via Nominatim,
    calcula a rota via OSRM e persiste o resultado no banco de dados.
    """
    cep_a_data = await fetch_viacep(req.cep_a)
    cep_b_data = await fetch_viacep(req.cep_b)

    lat_a, lon_a = await geocode_cep(cep_a_data)
    lat_b, lon_b = await geocode_cep(cep_b_data)

    route = await calculate_route_osrm(lat_a, lon_a, lat_b, lon_b)

    tempo_formatado = format_duration(route["tempo_estimado_min"])
    agora = datetime.now().isoformat()

    conn = get_db()
    cursor = conn.execute("""
        INSERT INTO consultas
            (cep_a, cep_b, logradouro_a, logradouro_b, cidade_a, cidade_b,
             estado_a, estado_b, distancia_km, tempo_estimado_min, tempo_formatado, criado_em)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
    """, (
        format_cep(req.cep_a), format_cep(req.cep_b),
        cep_a_data.get("logradouro"), cep_b_data.get("logradouro"),
        cep_a_data.get("localidade"), cep_b_data.get("localidade"),
        cep_a_data.get("uf"), cep_b_data.get("uf"),
        route["distancia_km"], route["tempo_estimado_min"],
        tempo_formatado, agora
    ))
    conn.commit()
    row_id = cursor.lastrowid
    row = conn.execute("SELECT * FROM consultas WHERE id = ?", (row_id,)).fetchone()
    conn.close()

    return dict(row)


@app.get("/history", response_model=list[RouteResponse], summary="Listar histórico de consultas")
def get_history(limit: int = 20, offset: int = 0):
    """Retorna o histórico de consultas realizadas, ordenadas da mais recente para a mais antiga."""
    conn = get_db()
    rows = conn.execute(
        "SELECT * FROM consultas ORDER BY id DESC LIMIT ? OFFSET ?",
        (limit, offset)
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.delete("/history/{consulta_id}", summary="Deletar consulta do histórico")
def delete_consulta(consulta_id: int):
    """Remove uma consulta específica do histórico."""
    conn = get_db()
    result = conn.execute("DELETE FROM consultas WHERE id = ?", (consulta_id,))
    conn.commit()
    conn.close()
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Consulta não encontrada")
    return {"ok": True, "id": consulta_id}


@app.get("/health", summary="Health check")
def health():
    return {"status": "ok", "timestamp": datetime.now().isoformat()}
