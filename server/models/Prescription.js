const mongoose = require('mongoose');

const medicationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    dosage: { type: String, required: true, trim: true },
    frequency: { type: String, required: true, trim: true },
    duration: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const prescriptionSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
    },
    medications: {
      type: [medicationSchema],
      required: true,
      validate: [(value) => value.length > 0, 'At least one medication is required'],
    },
    notes: {
      type: String,
      default: '',
    },
    validUntil: {
      type: Date,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Prescription', prescriptionSchema);
