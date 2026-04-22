import { useState, useEffect, useCallback } from "react";
import RouteForm from "./components/RouteForm";
import HistoryTable from "./components/HistoryTable";
import ResultCard from "./components/ResultCard";
import { calculateRoute, getHistory, deleteConsulta } from "./services/api";
import "./App.css";

function App() {
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadHistory = useCallback(async () => {
    try { setHistory(await getHistory()); } catch {}
  }, []);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  const handleSubmit = async ({ cepA, cepB }) => {
    setLoading(true); setError(null); setResult(null);
    try {
      const data = await calculateRoute(cepA, cepB);
      setResult(data);
      await loadHistory();
    } catch (err) {
      setError(err.message || "Erro ao calcular rota. Verifique os CEPs e tente novamente.");
    } finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    try { await deleteConsulta(id); await loadHistory(); if (result?.id === id) setResult(null); }
    catch { alert("Erro ao deletar consulta."); }
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-inner">
          <div className="logo">
            <div className="logo-icon">🚚</div>
            <div className="logo-text">
              <h1>TransitTimeEstimator</h1>
              <p>Cálculo de tempo entre CEPs</p>
            </div>
          </div>
          <span className="header-badge">🇧🇷 Brasil</span>
        </div>
      </header>

      <section className="hero">
        <div className="hero-inner">
          <div className="hero-content">
            <div className="hero-tag">🗺️ Simulador de Rotas</div>
            <h2>Calcule o tempo de viagem<br /><span>entre dois CEPs</span></h2>
            <p>Insira a origem e o destino para obter a estimativa de distância e tempo de deslocamento por estrada em todo o Brasil.</p>
            <div className="hero-stats">
              <div className="stat">
                <div className="stat-value">OSRM</div>
                <div className="stat-label">Motor de<br />roteamento</div>
              </div>
              <div className="stat">
                <div className="stat-value">ViaCEP</div>
                <div className="stat-label">Consulta de<br />endereços</div>
              </div>
              <div className="stat">
                <div className="stat-value">SQLite</div>
                <div className="stat-label">Histórico<br />persistido</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="info-strip">
        <div className="info-strip-inner">
          <div className="info-item"><span>📍</span> Geocodificação via OpenStreetMap</div>
          <div className="info-item"><span>🛣️</span> Rota calculada por estrada</div>
          <div className="info-item"><span>💾</span> Consultas salvas automaticamente</div>
          <div className="info-item"><span>⚡</span> APIs públicas e gratuitas</div>
        </div>
      </div>

      <main className="main">
        <div className="grid">
          <section className="card">
            <div className="card-header">
              <div className="card-title">
                <div className="card-title-icon">📍</div>
                Consultar Rota
              </div>
            </div>
            <div className="card-body">
              <RouteForm onSubmit={handleSubmit} loading={loading} />
              {error && <div className="alert alert-error"><span>⚠️</span>{error}</div>}
              {result && <ResultCard result={result} />}
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <div className="card-title">
                <div className="card-title-icon">📋</div>
                Histórico de Consultas
              </div>
              <span className="badge">{history.length} consultas</span>
            </div>
            <HistoryTable history={history} onDelete={handleDelete} onSelect={setResult} />
          </section>
        </div>
      </main>
    </div>
  );
}

export default App;
