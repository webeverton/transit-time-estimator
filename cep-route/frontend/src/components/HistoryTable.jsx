export default function HistoryTable({ history, onDelete, onSelect }) {
  if (history.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">🗺️</div>
        <p>Nenhuma consulta realizada ainda.</p>
        <p>Use o formulário ao lado para começar!</p>
      </div>
    );
  }

  const formatDate = (iso) => {
    const d = new Date(iso);
    return d.toLocaleString("pt-BR", {
      day: "2-digit", month: "2-digit", year: "2-digit",
      hour: "2-digit", minute: "2-digit"
    });
  };

  const formatCEP = (c) =>
    c.length === 8 ? `${c.slice(0, 5)}-${c.slice(5)}` : c;

  return (
    <div className="table-wrapper">
      <table className="table">
        <thead>
          <tr>
            <th>CEP A → B</th>
            <th>Cidades</th>
            <th>Tempo</th>
            <th>Dist.</th>
            <th>Data</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {history.map((row) => (
            <tr
              key={row.id}
              style={{ cursor: "pointer" }}
              onClick={() => onSelect(row)}
            >
              <td>
                <span className="cep-tag">{formatCEP(row.cep_a)}</span>
                <span style={{ margin: "0 4px", color: "#94a3b8" }}>→</span>
                <span className="cep-tag">{formatCEP(row.cep_b)}</span>
              </td>
              <td>
                <div className="city-text" style={{ fontSize: 12 }}>
                  {row.cidade_a || "—"} → {row.cidade_b || "—"}
                </div>
              </td>
              <td>
                <span className="time-tag">{row.tempo_formatado}</span>
              </td>
              <td>
                <span className="dist-text">{row.distancia_km} km</span>
              </td>
              <td>
                <span className="date-text">{formatDate(row.criado_em)}</span>
              </td>
              <td onClick={(e) => e.stopPropagation()}>
                <button
                  className="btn-icon"
                  title="Deletar"
                  onClick={() => onDelete(row.id)}
                >
                  🗑️
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
