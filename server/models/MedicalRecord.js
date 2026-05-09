const mongoose = require('mongoose');

const vitalDataSchema = new mongoose.Schema(
  {
    bloodPressure: String,
    heartRate: String,
    temperature: String,
    oxygenSaturation: String,
    weight: String,
    height: String,
  },
  { _id: false },
);

const medicalRecordSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    diagnosis: {
      type: String,
      required: true,
      trim: true,
    },
    symptoms: {
      type: [String],
      default: [],
    },
    testResults: {
      type: [String],
      default: [],
    },
    attachments: {
      type: [String],
      default: [],
    },
    vitalData: {
      type: vitalDataSchema,
      default: {},
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model('MedicalRecord', medicalRecordSchema);
