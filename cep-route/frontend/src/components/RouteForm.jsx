import { useState } from "react";

function formatCEP(value) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length > 5) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return digits;
}

export default function RouteForm({ onSubmit, loading }) {
  const [cepA, setCepA] = useState("");
  const [cepB, setCepB] = useState("");

  const isValid = (cep) => cep.replace(/\D/g, "").length === 8;
  const canSubmit = isValid(cepA) && isValid(cepB) && !loading;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmit({ cepA: cepA.replace(/\D/g, ""), cepB: cepB.replace(/\D/g, "") });
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="form-group">
        <label className="form-label">
          <span className="form-label-dot dot-a"></span>
          CEP de Origem
        </label>
        <input
          className="form-input"
          type="text"
          placeholder="00000-000"
          value={cepA}
          onChange={(e) => setCepA(formatCEP(e.target.value))}
          maxLength={9}
          autoComplete="off"
        />
      </div>

      <div className="route-arrow">↕ rota ↕</div>

      <div className="form-group">
        <label className="form-label">
          <span className="form-label-dot dot-b"></span>
          CEP de Destino
        </label>
        <input
          className="form-input"
          type="text"
          placeholder="00000-000"
          value={cepB}
          onChange={(e) => setCepB(formatCEP(e.target.value))}
          maxLength={9}
          autoComplete="off"
        />
      </div>

      <button className="btn btn-primary" type="submit" disabled={!canSubmit}>
        {loading ? (
          <><span className="spinner" /> Calculando rota...</>
        ) : (
          <>🚗 Calcular Tempo de Viagem</>
        )}
      </button>
    </form>
  );
}
