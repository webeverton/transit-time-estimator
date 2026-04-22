const BASE_URL = "http://localhost:8001";

async function handleResponse(res) {
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || `Erro HTTP ${res.status}`);
  }
  return data;
}

export async function calculateRoute(cepA, cepB) {
  const res = await fetch(`${BASE_URL}/route`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cep_a: cepA, cep_b: cepB }),
  });
  return handleResponse(res);
}

export async function getHistory(limit = 20) {
  const res = await fetch(`${BASE_URL}/history?limit=${limit}`);
  return handleResponse(res);
}

export async function deleteConsulta(id) {
  const res = await fetch(`${BASE_URL}/history/${id}`, { method: "DELETE" });
  return handleResponse(res);
}
