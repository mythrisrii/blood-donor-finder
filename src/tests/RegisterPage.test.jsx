import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import RegisterPage from '../pages/RegisterPage.jsx';
import { mockFetch, donorFixture } from './helpers.js';

const renderPage = () => render(<MemoryRouter><RegisterPage /></MemoryRouter>);

async function fillValidForm(phone = '9876543210') {
  await userEvent.type(screen.getByLabelText(/full name/i), 'Asha Reddy');
  await userEvent.selectOptions(screen.getByLabelText(/blood group/i), 'O+');
  await userEvent.type(screen.getByLabelText(/^age/i), '24');
  await userEvent.type(screen.getByLabelText(/city/i), 'Hyderabad');
  await userEvent.type(screen.getByLabelText(/mobile number/i), phone);
}

test('shows validation errors and does not call the API when the form is empty', async () => {
  const fetchMock = mockFetch({});
  renderPage();
  await userEvent.click(screen.getByRole('button', { name: /register as donor/i }));

  expect(screen.getByText(/enter your full name/i)).toBeInTheDocument();
  expect(screen.getByText(/select a blood group/i)).toBeInTheDocument();
  expect(screen.getByText(/valid 10-digit mobile number/i)).toBeInTheDocument();
  expect(screen.getByText(/age must be between 18 and 65/i)).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
});

test('submits a valid form (phone cleaned) and shows a success message', async () => {
  const fetchMock = mockFetch({ 'POST /donors': { status: 201, body: { donor: donorFixture() } } });
  renderPage();
  await fillValidForm('+91 98765 43210');
  await userEvent.click(screen.getByRole('button', { name: /register as donor/i }));

  await waitFor(() => expect(screen.getByText(/thank you, asha reddy/i)).toBeInTheDocument());
  const [, options] = fetchMock.mock.calls[0];
  expect(JSON.parse(options.body)).toEqual({
    name: 'Asha Reddy',
    bloodGroup: 'O+',
    city: 'Hyderabad',
    phone: '9876543210',
    age: 24,
  });
});

test('shows the server error when the phone is already registered', async () => {
  mockFetch({
    'POST /donors': { status: 409, body: { error: { message: 'A record with this phone already exists' } } },
  });
  renderPage();
  await fillValidForm();
  await userEvent.click(screen.getByRole('button', { name: /register as donor/i }));

  expect(await screen.findByRole('alert')).toHaveTextContent(/already exists/i);
});
