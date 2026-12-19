const request = require('supertest');
const app = require('../src/app');
const Donor = require('../src/models/Donor');
const db = require('./helpers/db');
const { DAY_MS } = require('../src/utils/cooldown');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.disconnect);

const validDonor = {
  name: 'Asha Reddy',
  bloodGroup: 'O+',
  city: 'Hyderabad',
  phone: '9876543210',
  age: 24,
};

const daysAgo = (n) => new Date(Date.now() - n * DAY_MS);

describe('POST /api/donors (register)', () => {
  test('creates a donor and returns 201', async () => {
    const res = await request(app).post('/api/donors').send(validDonor);
    expect(res.status).toBe(201);
    expect(res.body.donor).toMatchObject({
      name: 'Asha Reddy',
      bloodGroup: 'O+',
      isAvailable: true,
      canDonateNow: true,
      nextEligibleDate: null,
    });
    expect(res.body.donor.id).toBeDefined();
  });

  test('normalizes the phone number', async () => {
    const res = await request(app)
      .post('/api/donors')
      .send({ ...validDonor, phone: '+91 98765 43210' });
    expect(res.status).toBe(201);
    expect(res.body.donor.phone).toBe('9876543210');
  });

  test('rejects invalid data with field-level messages', async () => {
    const res = await request(app)
      .post('/api/donors')
      .send({ name: 'A', bloodGroup: 'Z+', city: '', phone: '12345', age: 15 });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Validation failed');
    expect(Object.keys(res.body.error.details)).toEqual(
      expect.arrayContaining(['name', 'bloodGroup', 'city', 'phone', 'age'])
    );
  });

  test('rejects a non-integer age', async () => {
    const res = await request(app).post('/api/donors').send({ ...validDonor, age: 24.5 });
    expect(res.status).toBe(400);
    expect(res.body.error.details.age).toMatch(/whole number/);
  });

  test('rejects a duplicate phone number with 409', async () => {
    await request(app).post('/api/donors').send(validDonor);
    await Donor.init(); // make sure the unique index exists
    const res = await request(app)
      .post('/api/donors')
      .send({ ...validDonor, name: 'Someone Else' });
    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/already exists/);
  });

  test('ignores fields a client should not set', async () => {
    const res = await request(app)
      .post('/api/donors')
      .send({ ...validDonor, lastDonationDate: new Date().toISOString() });
    expect(res.status).toBe(201);
    expect(res.body.donor.lastDonationDate).toBeNull();
  });

  test('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/donors')
      .set('Content-Type', 'application/json')
      .send('{"name": ');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/JSON/);
  });
});

describe('GET /api/donors (search)', () => {
  beforeEach(async () => {
    await Donor.create([
      { ...validDonor, name: 'Available O+ Hyd', phone: '9000000001' },
      { ...validDonor, name: 'Switched Off', phone: '9000000002', isAvailable: false },
      { ...validDonor, name: 'In Cooldown', phone: '9000000003', lastDonationDate: daysAgo(10) },
      { ...validDonor, name: 'Cooldown Over', phone: '9000000004', lastDonationDate: daysAgo(100) },
      { ...validDonor, name: 'A+ Pune', phone: '9000000005', bloodGroup: 'A+', city: 'Pune' },
    ]);
  });

  test('by default returns only donors who can donate now', async () => {
    const res = await request(app).get('/api/donors');
    const names = res.body.donors.map((d) => d.name).sort();
    expect(names).toEqual(['A+ Pune', 'Available O+ Hyd', 'Cooldown Over']);
  });

  test('availableOnly=false returns everyone', async () => {
    const res = await request(app).get('/api/donors?availableOnly=false');
    expect(res.body.count).toBe(5);
  });

  test('filters by blood group (URL-encoded +)', async () => {
    const res = await request(app).get('/api/donors?bloodGroup=A%2B');
    expect(res.body.donors.map((d) => d.name)).toEqual(['A+ Pune']);
  });

  test('accepts an unencoded + (arrives as a space)', async () => {
    const res = await request(app).get('/api/donors?bloodGroup=A+');
    expect(res.status).toBe(200);
    expect(res.body.donors.map((d) => d.name)).toEqual(['A+ Pune']);
  });

  test('filters by city, case-insensitive and partial', async () => {
    const res = await request(app).get('/api/donors?city=hyd');
    expect(res.body.count).toBe(2);
    expect(res.body.donors.every((d) => d.city === 'Hyderabad')).toBe(true);
  });

  test('treats regex characters in city literally', async () => {
    const res = await request(app).get('/api/donors?city=.*');
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(0);
  });

  test('rejects an unknown blood group', async () => {
    const res = await request(app).get('/api/donors?bloodGroup=XYZ');
    expect(res.status).toBe(400);
  });

  test('flags cooldown donors correctly when listing everyone', async () => {
    const res = await request(app).get('/api/donors?availableOnly=false&city=hyd');
    const cooldown = res.body.donors.find((d) => d.name === 'In Cooldown');
    expect(cooldown.canDonateNow).toBe(false);
    expect(cooldown.nextEligibleDate).not.toBeNull();
  });
});

describe('PATCH /api/donors/:id/availability', () => {
  test('switches availability off and on', async () => {
    const { body } = await request(app).post('/api/donors').send(validDonor);
    const off = await request(app)
      .patch(`/api/donors/${body.donor.id}/availability`)
      .send({ isAvailable: false });
    expect(off.status).toBe(200);
    expect(off.body.donor.isAvailable).toBe(false);
    expect(off.body.donor.canDonateNow).toBe(false);

    const on = await request(app)
      .patch(`/api/donors/${body.donor.id}/availability`)
      .send({ isAvailable: true });
    expect(on.body.donor.canDonateNow).toBe(true);
  });

  test('rejects a non-boolean value', async () => {
    const { body } = await request(app).post('/api/donors').send(validDonor);
    const res = await request(app)
      .patch(`/api/donors/${body.donor.id}/availability`)
      .send({ isAvailable: 'yes' });
    expect(res.status).toBe(400);
  });

  test('returns 400 for a malformed id and 404 for an unknown one', async () => {
    const bad = await request(app).patch('/api/donors/not-an-id/availability').send({ isAvailable: true });
    expect(bad.status).toBe(400);
    const missing = await request(app)
      .patch('/api/donors/64b7f0f2f2f2f2f2f2f2f2f2/availability')
      .send({ isAvailable: true });
    expect(missing.status).toBe(404);
  });
});

describe('POST /api/donors/:id/donations (90-day cooldown)', () => {
  const create = async () => (await request(app).post('/api/donors').send(validDonor)).body.donor;

  test('records a donation and starts the cooldown', async () => {
    const donor = await create();
    const res = await request(app).post(`/api/donors/${donor.id}/donations`).send({});
    expect(res.status).toBe(201);
    expect(res.body.donor.lastDonationDate).not.toBeNull();
    expect(res.body.donor.canDonateNow).toBe(false);
    const gap =
      new Date(res.body.donor.nextEligibleDate) - new Date(res.body.donor.lastDonationDate);
    expect(gap).toBe(90 * DAY_MS);
  });

  test('blocks a second donation inside the 90 days with 409', async () => {
    const donor = await create();
    await request(app).post(`/api/donors/${donor.id}/donations`).send({});
    const again = await request(app).post(`/api/donors/${donor.id}/donations`).send({});
    expect(again.status).toBe(409);
    expect(again.body.error.message).toMatch(/90-day cooldown/);
  });

  test('allows a donation once 90 days have passed', async () => {
    const donor = await create();
    await Donor.findByIdAndUpdate(donor.id, { lastDonationDate: daysAgo(91) });
    const res = await request(app).post(`/api/donors/${donor.id}/donations`).send({});
    expect(res.status).toBe(201);
  });

  test('accepts a past donation date', async () => {
    const donor = await create();
    const res = await request(app)
      .post(`/api/donors/${donor.id}/donations`)
      .send({ donatedOn: daysAgo(100).toISOString() });
    expect(res.status).toBe(201);
    expect(res.body.donor.canDonateNow).toBe(true);
  });

  test('rejects a future date and an invalid date', async () => {
    const donor = await create();
    const future = await request(app)
      .post(`/api/donors/${donor.id}/donations`)
      .send({ donatedOn: new Date(Date.now() + 2 * DAY_MS).toISOString() });
    expect(future.status).toBe(400);
    const invalid = await request(app)
      .post(`/api/donors/${donor.id}/donations`)
      .send({ donatedOn: 'not-a-date' });
    expect(invalid.status).toBe(400);
  });
});

describe('misc', () => {
  test('GET /api/health works', async () => {
    const res = await request(app).get('/api/health');
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('unknown routes return a JSON 404', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toMatch(/Route not found/);
  });
});
