// Fills the database with sample data for demos and screenshots.
//   npm run seed            -> adds sample data only if the database is empty
//   npm run seed -- --reset -> deletes existing donors/requests first
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const Donor = require('../src/models/Donor');
const BloodRequest = require('../src/models/BloodRequest');
const { DAY_MS } = require('../src/utils/cooldown');

const daysAgo = (n) => new Date(Date.now() - n * DAY_MS);

const donors = [
  { name: 'Asha Reddy', bloodGroup: 'O+', city: 'Hyderabad', phone: '9000000001', age: 24 },
  { name: 'Karthik Rao', bloodGroup: 'A+', city: 'Hyderabad', phone: '9000000002', age: 29 },
  { name: 'Sneha Patel', bloodGroup: 'B+', city: 'Hyderabad', phone: '9000000003', age: 27 },
  { name: 'Imran Khan', bloodGroup: 'O-', city: 'Hyderabad', phone: '9000000004', age: 33, lastDonationDate: daysAgo(20) },
  { name: 'Divya Nair', bloodGroup: 'AB+', city: 'Bengaluru', phone: '9000000005', age: 31 },
  { name: 'Rahul Verma', bloodGroup: 'B+', city: 'Pune', phone: '9000000006', age: 38, isAvailable: false },
  { name: 'Meena Iyer', bloodGroup: 'A-', city: 'Chennai', phone: '9000000007', age: 26, lastDonationDate: daysAgo(120) },
  { name: 'Arjun Das', bloodGroup: 'O+', city: 'Vijayawada', phone: '9000000008', age: 22 },
  { name: 'Fatima Sheikh', bloodGroup: 'B-', city: 'Hyderabad', phone: '9000000009', age: 35 },
  { name: 'Vikram Singh', bloodGroup: 'O+', city: 'Hyderabad', phone: '9000000010', age: 41, lastDonationDate: daysAgo(95) },
];

const requests = [
  { patientName: 'Ravi Kumar', bloodGroup: 'B+', city: 'Hyderabad', hospital: 'City Care Hospital', unitsNeeded: 2, urgency: 'critical', contactPhone: '9811111111', notes: 'Emergency surgery this evening' },
  { patientName: 'Lakshmi Devi', bloodGroup: 'O+', city: 'Hyderabad', hospital: 'Sunrise Medical Centre', unitsNeeded: 1, urgency: 'high', contactPhone: '9822222222', notes: 'Needed within 24 hours' },
  { patientName: 'Mohan Babu', bloodGroup: 'A+', city: 'Bengaluru', hospital: 'Green Valley Hospital', unitsNeeded: 3, urgency: 'normal', contactPhone: '9833333333' },
  { patientName: 'Priya Sharma', bloodGroup: 'AB+', city: 'Pune', hospital: 'Lifeline Hospital', unitsNeeded: 1, urgency: 'high', contactPhone: '9844444444' },
];

async function seed() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing (see .env.example)');
  await mongoose.connect(process.env.MONGODB_URI);

  if (process.argv.includes('--reset')) {
    await Donor.deleteMany({});
    await BloodRequest.deleteMany({});
    console.log('Existing data deleted.');
  } else if ((await Donor.countDocuments()) > 0) {
    console.log('Database already has data. Run "npm run seed -- --reset" to replace it.');
    return;
  }

  await Donor.init();
  await Donor.create(donors);
  await BloodRequest.create(requests);
  console.log(`Added ${donors.length} donors and ${requests.length} requests.`);
}

seed()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
