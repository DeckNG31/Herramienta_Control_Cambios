const API_BASE_URL = '/api';

// Helper function for fetch calls
async function fetchApi(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  const response = await fetch(url, { ...options, headers });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || `HTTP error! status: ${response.status}`);
  }
  
  return await response.json();
}

export const api = {
  getUserInfo: () => fetchApi('/user'),
  getEstadisticas: () => fetchApi('/estadisticas'),
  getResumenPorPC: (filtros) => fetchApi('/historial/resumen', { method: 'POST', body: JSON.stringify(filtros) }),
  
  getPCs: () => fetchApi('/pcs'),
  getPCsDropdown: () => fetchApi('/pcs/dropdown'),
  registrarPC: (data) => fetchApi('/pcs', { method: 'POST', body: JSON.stringify(data) }),
  editarPC: (id, data) => fetchApi(`/pcs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  
  getHistorial: () => fetchApi('/historial'),
  getRegistro: (id) => fetchApi(`/historial/${id}`),
  registrarCambio: (data) => fetchApi('/historial', { method: 'POST', body: JSON.stringify(data) }),
  editarRegistro: (id, data) => fetchApi(`/historial/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  eliminarRegistro: (id) => fetchApi(`/historial/${id}`, { method: 'DELETE' }),
  
  // Impresoras (gestión local)
  getImpresoras: () => fetchApi('/impresoras'),
  getImpresorasDropdown: () => fetchApi('/impresoras/dropdown'),
  registrarImpresora: (data) => fetchApi('/impresoras', { method: 'POST', body: JSON.stringify(data) }),
  editarImpresora: (id, data) => fetchApi(`/impresoras/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  eliminarImpresora: (id) => fetchApi(`/impresoras/${id}`, { method: 'DELETE' }),

  // GLPI
  getPrinters: () => fetchApi('/glpi/printers'),
  getToners: () => fetchApi('/glpi/toners'),
  getTonersConsumo: (year, delegacion) => {
    let url = '/glpi/toners/consumo';
    const params = new URLSearchParams();
    if (year) params.append('year', year);
    if (delegacion) params.append('delegacion', delegacion);
    if (params.toString()) url += `?${params.toString()}`;
    return fetchApi(url);
  },
  syncComputers: () => fetchApi('/glpi/sync-computers', { method: 'POST' }),
  
  getWikiAll: () => fetchApi('/wiki'),
  getWiki: (id) => fetchApi(`/wiki/${id}`),
  crearWiki: (data) => fetchApi('/wiki', { method: 'POST', body: JSON.stringify(data) }),
  editarWiki: (id, data) => fetchApi(`/wiki/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  eliminarWiki: (id) => fetchApi(`/wiki/${id}`, { method: 'DELETE' })
};
