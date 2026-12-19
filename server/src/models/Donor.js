const mongoose = require('mongoose');
const { BLOOD_GROUPS, PHONE_REGEX } = require('../utils/constants');
const { normalizePhone } = require('../utils/helpers');
const { nextEligibleDate, isEligible } = require('../utils/cooldown');

const donorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name must be at most 80 characters'],
    },
    bloodGroup: {
      type: String,
      required: [true, 'Blood group is required'],
      enum: { values: BLOOD_GROUPS, message: '{VALUE} is not a valid blood group' },
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      minlength: [2, 'City must be at least 2 characters'],
      maxlength: [60, 'City must be at most 60 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      unique: true,
      set: normalizePhone,
      match: [PHONE_REGEX, 'Phone must be a valid 10-digit Indian mobile number'],
    },
    age: {
      type: Number,
      required: [true, 'Age is required'],
      min: [18, 'Donor must be at least 18 years old'],
      max: [65, 'Donor must be at most 65 years old'],
      validate: { validator: Number.isInteger, message: 'Age must be a whole number' },
    },
    // The donor's own switch: "I am willing to donate right now".
    isAvailable: { type: Boolean, default: true },
    // Set when a donation is recorded; drives the 90-day cooldown.
    lastDonationDate: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete ret._id;
        delete ret.__v;
        delete ret.id;
        ret.id = doc._id.toString();
        return ret;
      },
    },
  }
);

// Computed fields (not stored in MongoDB, added to every JSON response).
donorSchema.virtual('nextEligibleDate').get(function () {
  return nextEligibleDate(this.lastDonationDate);
});
donorSchema.virtual('canDonateNow').get(function () {
  return this.isAvailable && isEligible(this.lastDonationDate);
});

// Speeds up the most common search: by blood group and city.
donorSchema.index({ bloodGroup: 1, city: 1 });

module.exports = mongoose.model('Donor', donorSchema);
