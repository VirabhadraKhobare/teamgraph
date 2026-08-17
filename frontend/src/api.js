const BASE = import.meta.env.VITE_API_URL || "http://localhost:4000/api";

async function request(path) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`);
  } catch (err) {
    // Network-level failure (server down, CORS, offline)
    throw new Error("unreachable");
  }
  if (!res.ok) {
    if (res.status === 503) throw new Error("unreachable");
    if (res.status === 404) throw new Error("not_found");
    throw new Error("unknown");
  }
  return res.json();
}

export const api = {
  stats: () => request("/stats"),
  searchPeople: (term) => request(`/people/search?q=${encodeURIComponent(term)}`),
  person: (id) => request(`/people/${id}`),
  recommendations: (id) => request(`/people/${id}/recommendations`),
  path: (fromId, toId) => request(`/people/${fromId}/path/${toId}`),
  skills: () => request("/skills"),
  experts: (skillId) => request(`/skills/${skillId}/experts`),
};
