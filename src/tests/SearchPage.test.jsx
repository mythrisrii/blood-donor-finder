import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SearchPage from '../pages/SearchPage.jsx';
import { mockFetch, donorFixture } from './helpers.js';

test('loads donors on mount and shows their availability status', async () => {
  mockFetch({
    'GET /donors': {
      body: {
        count: 2,
        donors: [
          donorFixture(),
          donorFixture({
            id: 'd2',
            name: 'Imran Khan',
            bloodGroup: 'O-',
            lastDonationDate: '2026-12-01T00:00:00Z',
            nextEligibleDate: '2099-03-01T00:00:00Z',
            canDonateNow: false,
          }),
        ],
      },
    },
  });
  render(<SearchPage />);

  expect(await screen.findByText('Asha Reddy')).toBeInTheDocument();
  expect(screen.getByText(/available to donate/i)).toBeInTheDocument();
  expect(screen.getByText(/in cooldown until/i)).toBeInTheDocument();
  // A donor in cooldown cannot have a donation recorded.
  const buttons = screen.getAllByRole('button', { name: /record donation/i });
  expect(buttons[0]).toBeEnabled();
  expect(buttons[1]).toBeDisabled();
});

test('sends the blood group URL-encoded so "+" is not lost', async () => {
  const fetchMock = mockFetch({ 'GET /donors': { body: { count: 0, donors: [] } } });
  render(<SearchPage />);
  await screen.findByText(/no donors match/i);

  await userEvent.selectOptions(screen.getByLabelText(/blood group/i), 'A+');
  await userEvent.type(screen.getByLabelText(/city/i), 'Hyd');
  await userEvent.click(screen.getByRole('button', { name: /^search$/i }));

  await waitFor(() => {
    const lastUrl = String(fetchMock.mock.calls.at(-1)[0]);
    expect(lastUrl).toContain('bloodGroup=A%2B');
    expect(lastUrl).toContain('city=Hyd');
  });
});

test('shows an error message when the server cannot be reached', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  render(<SearchPage />);
  expect(await screen.findByRole('alert')).toHaveTextContent(/cannot reach the server/i);
});

test('toggling availability calls the API and reloads the list', async () => {
  const fetchMock = mockFetch({
    'GET /donors': { body: { count: 1, donors: [donorFixture()] } },
    'PATCH /donors/d1/availability': { body: { donor: donorFixture({ isAvailable: false }) } },
  });
  render(<SearchPage />);
  await userEvent.click(await screen.findByRole('button', { name: /mark unavailable/i }));

  await waitFor(() => expect(screen.getByText(/now marked as unavailable/i)).toBeInTheDocument());
  const patch = fetchMock.mock.calls.find(([, o]) => o?.method === 'PATCH');
  expect(JSON.parse(patch[1].body)).toEqual({ isAvailable: false });
});
