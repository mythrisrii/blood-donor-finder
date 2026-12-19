// All communication with the backend goes through this one file.
const BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiRequestError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.details = details; // { fieldName: "message" } for validation errors
  }
}

async function request(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiRequestError('Cannot reach the server. Is the backend running?', 0);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiRequestError(
      data.error?.message || 'Something went wrong',
      response.status,
      data.error?.details
    );
  }
  return data;
}

// Builds "?a=1&b=2", skipping empty values. URLSearchParams encodes "+" as %2B,
// which matters for blood groups like "A+".
function toQuery(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== '' && value !== undefined && value !== null) search.set(key, String(value));
  });
  const text = search.toString();
  return text ? `?${text}` : '';
}

export const api = {
  searchDonors: (filters) => request(`/donors${toQuery(filters)}`),
  registerDonor: (donor) => request('/donors', { method: 'POST', body: donor }),
  setAvailability: (id, isAvailable) =>
    request(`/donors/${id}/availability`, { method: 'PATCH', body: { isAvailable } }),
  recordDonation: (id) => request(`/donors/${id}/donations`, { method: 'POST', body: {} }),

  listRequests: (filters) => request(`/requests${toQuery(filters)}`),
  createRequest: (data) => request('/requests', { method: 'POST', body: data }),
  fulfilRequest: (id) => request(`/requests/${id}/fulfil`, { method: 'PATCH' }),
  findMatches: (id) => request(`/requests/${id}/matches`),
};
