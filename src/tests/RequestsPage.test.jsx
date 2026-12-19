import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RequestsPage from '../pages/RequestsPage.jsx';
import { mockFetch, donorFixture } from './helpers.js';

const requestFixture = (overrides = {}) => ({
  id: 'r1',
  patientName: 'Ravi Kumar',
  bloodGroup: 'B+',
  city: 'Hyderabad',
  hospital: 'City Care Hospital',
  unitsNeeded: 2,
  urgency: 'critical',
  contactPhone: '9811111111',
  notes: 'Surgery tonight',
  status: 'open',
  createdAt: '2026-12-10T00:00:00Z',
  ...overrides,
});

test('shows the board and lets you find matching donors for a request', async () => {
  mockFetch({
    'GET /requests': { body: { count: 1, requests: [requestFixture()] } },
    'GET /requests/r1/matches': {
      body: { count: 1, donors: [donorFixture({ name: 'Sneha Patel', bloodGroup: 'B+' })] },
    },
  });
  render(<RequestsPage />);

  expect(await screen.findByText('Ravi Kumar')).toBeInTheDocument();
  expect(within(screen.getByRole('article')).getByText('critical')).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: /find matching donors/i }));
  expect(await screen.findByText(/1 matching donor in hyderabad/i)).toBeInTheDocument();
  expect(screen.getByText(/sneha patel/i)).toBeInTheDocument();
});

test('marking a request fulfilled calls the API', async () => {
  const fetchMock = mockFetch({
    'GET /requests': { body: { count: 1, requests: [requestFixture()] } },
    'PATCH /requests/r1/fulfil': { body: { request: requestFixture({ status: 'fulfilled' }) } },
  });
  render(<RequestsPage />);
  await userEvent.click(await screen.findByRole('button', { name: /mark fulfilled/i }));

  expect(await screen.findByText(/marked as fulfilled/i)).toBeInTheDocument();
  const called = fetchMock.mock.calls.some(
    ([url, options]) => String(url).endsWith('/r1/fulfil') && options.method === 'PATCH'
  );
  expect(called).toBe(true);
});

test('the post form validates before sending', async () => {
  const fetchMock = mockFetch({ 'GET /requests': { body: { count: 0, requests: [] } } });
  render(<RequestsPage />);
  await screen.findByText(/no requests match/i);

  await userEvent.click(screen.getByRole('button', { name: /post request/i }));
  expect(screen.getByText(/enter the patient name/i)).toBeInTheDocument();
  expect(screen.getByText(/enter the hospital name/i)).toBeInTheDocument();
  expect(fetchMock.mock.calls.some(([, o]) => o?.method === 'POST')).toBe(false);
});
