const request = require('supertest');
const app = require('../src/app');
const Donor = require('../src/models/Donor');
const BloodRequest = require('../src/models/BloodRequest');
const db = require('./helpers/db');
const { DAY_MS } = require('../src/utils/cooldown');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.disconnect);

const validRequest = {
  patientName: 'Ravi Kumar',
  bloodGroup: 'B+',
  city: 'Hyderabad',
  hospital: 'City Care Hospital',
  unitsNeeded: 2,
  urgency: 'high',
  contactPhone: '9812345678',
  notes: 'Surgery tomorrow morning',
};

describe('POST /api/requests', () => {
  test('creates an open request', async () => {
    const res = await request(app).post('/api/requests').send(validRequest);
    expect(res.status).toBe(201);
    expect(res.body.request).toMatchObject({ status: 'open', urgency: 'high', unitsNeeded: 2 });
  });

  test('urgency defaults to normal', async () => {
    const { urgency, ...rest } = validRequest;
    const res = await request(app).post('/api/requests').send(rest);
    expect(res.body.request.urgency).toBe('normal');
  });

  test('rejects invalid data with field-level messages', async () => {
    const res = await request(app).post('/api/requests').send({
      patientName: '',
      bloodGroup: 'Q+',
      city: 'H',
      hospital: '',
      unitsNeeded: 50,
      urgency: 'whenever',
      contactPhone: '111',
    });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details)).toEqual(
      expect.arrayContaining(['patientName', 'bloodGroup', 'hospital', 'unitsNeeded', 'urgency', 'contactPhone'])
    );
  });

  test('a client cannot create an already-fulfilled request', async () => {
    const res = await request(app)
      .post('/api/requests')
      .send({ ...validRequest, status: 'fulfilled' });
    expect(res.body.request.status).toBe('open');
  });
});

describe('GET /api/requests (board)', () => {
  beforeEach(async () => {
    await BloodRequest.create({ ...validRequest, patientName: 'Normal 1', urgency: 'normal' });
    await BloodRequest.create({ ...validRequest, patientName: 'Critical 1', urgency: 'critical' });
    await BloodRequest.create({ ...validRequest, patientName: 'High 1', urgency: 'high' });
    await BloodRequest.create({
      ...validRequest,
      patientName: 'Done',
      status: 'fulfilled',
      fulfilledAt: new Date(),
    });
  });

  test('shows only open requests, most urgent first', async () => {
    const res = await request(app).get('/api/requests');
    expect(res.body.requests.map((r) => r.patientName)).toEqual([
      'Critical 1',
      'High 1',
      'Normal 1',
    ]);
  });

  test('status=all and status=fulfilled work', async () => {
    const all = await request(app).get('/api/requests?status=all');
    expect(all.body.count).toBe(4);
    const done = await request(app).get('/api/requests?status=fulfilled');
    expect(done.body.requests.map((r) => r.patientName)).toEqual(['Done']);
  });

  test('rejects an invalid status', async () => {
    const res = await request(app).get('/api/requests?status=weird');
    expect(res.status).toBe(400);
  });

  test('filters by blood group and city', async () => {
    const none = await request(app).get('/api/requests?bloodGroup=O-');
    expect(none.body.count).toBe(0);
    const some = await request(app).get('/api/requests?bloodGroup=B%2B&city=hyder');
    expect(some.body.count).toBe(3);
  });
});

describe('PATCH /api/requests/:id/fulfil', () => {
  test('marks a request fulfilled, and only once', async () => {
    const { body } = await request(app).post('/api/requests').send(validRequest);
    const first = await request(app).patch(`/api/requests/${body.request.id}/fulfil`);
    expect(first.status).toBe(200);
    expect(first.body.request.status).toBe('fulfilled');
    expect(first.body.request.fulfilledAt).not.toBeNull();

    const second = await request(app).patch(`/api/requests/${body.request.id}/fulfil`);
    expect(second.status).toBe(409);
  });

  test('returns 404 for an unknown request and 400 for a bad id', async () => {
    const missing = await request(app).patch('/api/requests/64b7f0f2f2f2f2f2f2f2f2f2/fulfil');
    expect(missing.status).toBe(404);
    const bad = await request(app).patch('/api/requests/xyz/fulfil');
    expect(bad.status).toBe(400);
  });
});

describe('GET /api/requests/:id/matches', () => {
  test('returns only available donors with the same blood group and city', async () => {
    const donor = { name: 'D', age: 30, city: 'Hyderabad', bloodGroup: 'B+' };
    await Donor.create([
      { ...donor, name: 'Match', phone: '9100000001' },
      { ...donor, name: 'Other city', phone: '9100000002', city: 'Pune' },
      { ...donor, name: 'Other group', phone: '9100000003', bloodGroup: 'A+' },
      { ...donor, name: 'Switched off', phone: '9100000004', isAvailable: false },
      { ...donor, name: 'In cooldown', phone: '9100000005', lastDonationDate: new Date(Date.now() - 5 * DAY_MS) },
    ]);
    const { body } = await request(app).post('/api/requests').send(validRequest);
    const res = await request(app).get(`/api/requests/${body.request.id}/matches`);
    expect(res.status).toBe(200);
    expect(res.body.donors.map((d) => d.name)).toEqual(['Match']);
  });
});
