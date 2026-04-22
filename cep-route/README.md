# 🗺️ CEP Route Estimator

Aplicação web para calcular o **tempo estimado de viagem** entre dois CEPs brasileiros.

## ✨ Stack

| Camada     | Tecnologia                          |
|------------|-------------------------------------|
| Backend    | Python 3.12 + FastAPI               |
| Banco      | SQLite (via stdlib)                 |
| Frontend   | React 18 + Vite                     |
| CEP        | ViaCEP (gratuito, sem chave)        |
| Geocoding  | Nominatim / OpenStreetMap (gratuito)|
| Roteamento | OSRM Demo Server (gratuito)         |
| Infra      | Docker Compose                      |

---

## 🚀 Rodando com Docker Compose (recomendado)

### Pré-requisitos
- [Docker](https://docs.docker.com/get-docker/) instalado
- [Docker Compose](https://docs.docker.com/compose/install/) instalado

### Subir tudo com um comando

```bash
git clone <seu-repo>
cd cep-route
docker-compose up --build
```

Aguarde o build (~1 min na primeira vez) e acesse:

| Serviço       | URL                          |
|---------------|------------------------------|
| Interface Web | http://localhost:5173        |
| API REST      | http://localhost:8000        |
| Swagger UI    | http://localhost:8000/docs   |
| ReDoc         | http://localhost:8000/redoc  |

Para parar: `docker-compose down`

---

## 🛠️ Rodando manualmente (sem Docker)

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate       # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## 📡 Endpoints da API

### `POST /route`
Calcula a rota entre dois CEPs e persiste no banco.

**Body:**
```json
{
  "cep_a": "01310100",
  "cep_b": "30130010"
}
```

**Resposta:**
```json
{
  "id": 1,
  "cep_a": "01310100",
  "cep_b": "30130010",
  "cidade_a": "São Paulo",
  "cidade_b": "Belo Horizonte",
  "estado_a": "SP",
  "estado_b": "MG",
  "distancia_km": 491.3,
  "tempo_estimado_min": 318.5,
  "tempo_formatado": "5h 18min",
  "criado_em": "2024-11-01T14:32:00"
}
```

### `GET /history?limit=20&offset=0`
Lista o histórico de consultas.

### `DELETE /history/{id}`
Remove uma consulta do histórico.

### `GET /health`
Health check da API.

---

## 🗄️ Banco de Dados

O SQLite é criado automaticamente em `routes.db` (ou `/data/routes.db` no Docker).

**Tabela `consultas`:**

| Coluna               | Tipo    | Descrição                    |
|----------------------|---------|------------------------------|
| id                   | INTEGER | PK auto-increment            |
| cep_a                | TEXT    | CEP de origem                |
| cep_b                | TEXT    | CEP de destino               |
| logradouro_a/b       | TEXT    | Endereço dos CEPs            |
| cidade_a/b           | TEXT    | Cidades                      |
| estado_a/b           | TEXT    | Estados (UF)                 |
| distancia_km         | REAL    | Distância em km              |
| tempo_estimado_min   | REAL    | Tempo em minutos             |
| tempo_formatado      | TEXT    | Ex: "5h 18min"               |
| criado_em            | TEXT    | ISO 8601 timestamp           |

---

## 🔁 Fluxo da Aplicação

```
Usuário informa CEP A e CEP B
        ↓
FastAPI consulta ViaCEP (A e B)
        ↓
Nominatim geocodifica endereços → lat/lon
        ↓
OSRM calcula distância e tempo de viagem
        ↓
Resultado persistido no SQLite
        ↓
Resposta retornada ao frontend React
```

---

## ⚠️ Observações

- O **OSRM Demo Server** é público e pode ter instabilidade ocasional. Para uso em produção, considere hospedar sua própria instância OSRM.
- O **Nominatim** tem limite de 1 req/segundo por IP. Para alto volume, use um servidor próprio ou a API do Google Maps.
- CEPs de caixas postais ou grandes receptores podem não ter logradouro — nesses casos o geocoding usa cidade/estado como fallback.
