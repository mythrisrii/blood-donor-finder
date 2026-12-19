const mongoose = require('mongoose');
const {
  BLOOD_GROUPS,
  URGENCY_LEVELS,
  REQUEST_STATUSES,
  PHONE_REGEX,
} = require('../utils/constants');
const { normalizePhone } = require('../utils/helpers');

const bloodRequestSchema = new mongoose.Schema(
  {
    patientName: {
      type: String,
      required: [true, 'Patient name is required'],
      trim: true,
      minlength: [2, 'Patient name must be at least 2 characters'],
      maxlength: [80, 'Patient name must be at most 80 characters'],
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
    hospital: {
      type: String,
      required: [true, 'Hospital is required'],
      trim: true,
      maxlength: [120, 'Hospital must be at most 120 characters'],
    },
    unitsNeeded: {
      type: Number,
      required: [true, 'Units needed is required'],
      min: [1, 'At least 1 unit is needed'],
      max: [10, 'At most 10 units can be requested at once'],
      validate: { validator: Number.isInteger, message: 'Units must be a whole number' },
    },
    urgency: {
      type: String,
      enum: { values: URGENCY_LEVELS, message: '{VALUE} is not a valid urgency level' },
      default: 'normal',
    },
    contactPhone: {
      type: String,
      required: [true, 'Contact phone is required'],
      set: normalizePhone,
      match: [PHONE_REGEX, 'Phone must be a valid 10-digit Indian mobile number'],
    },
    notes: { type: String, trim: true, maxlength: [300, 'Notes must be at most 300 characters'] },
    status: { type: String, enum: REQUEST_STATUSES, default: 'open' },
    fulfilledAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        ret.id = doc._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

bloodRequestSchema.index({ status: 1, bloodGroup: 1, city: 1 });

module.exports = mongoose.model('BloodRequest', bloodRequestSchema);
