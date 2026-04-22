export default function ResultCard({ result }) {
  if (!result) return null;
  const cityA = [result.cidade_a, result.estado_a].filter(Boolean).join("/");
  const cityB = [result.cidade_b, result.estado_b].filter(Boolean).join("/");
  return (
    <div className="result">
      <div className="result-header">✅ Rota calculada com sucesso</div>
      <div className="result-body">
        <div className="result-metrics">
          <div className="metric">
            <div className="metric-value">{result.tempo_formatado}</div>
            <div className="metric-label">⏱️ Tempo estimado</div>
          </div>
          <div className="metric">
            <div className="metric-value">{result.distancia_km?.toFixed(0)} km</div>
            <div className="metric-label">📏 Distância</div>
          </div>
        </div>
        {(cityA || cityB) && (
          <div className="result-route">
            <span className="route-pill">📍 {cityA || result.cep_a}</span>
            <span>→</span>
            <span className="route-pill">📍 {cityB || result.cep_b}</span>
          </div>
        )}
      </div>
    </div>
  );
}
