import { vi } from 'vitest';

// Replaces fetch with a fake. `routes` maps "METHOD /path" (without query) to a response.
// Returns the mock so tests can inspect which URLs were called.
export function mockFetch(routes) {
  const mock = vi.fn(async (url, options = {}) => {
    const method = options.method || 'GET';
    const path = String(url).split('?')[0].replace(/^\/api/, '');
    const key = `${method} ${path}`;
    const result = routes[key];
    if (!result) {
      return { ok: false, status: 404, json: async () => ({ error: { message: `No mock for ${key}` } }) };
    }
    const status = result.status || 200;
    return { ok: status < 400, status, json: async () => result.body };
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}

export const donorFixture = (overrides = {}) => ({
  id: 'd1',
  name: 'Asha Reddy',
  bloodGroup: 'O+',
  city: 'Hyderabad',
  phone: '9876543210',
  age: 24,
  isAvailable: true,
  lastDonationDate: null,
  nextEligibleDate: null,
  canDonateNow: true,
  ...overrides,
});
