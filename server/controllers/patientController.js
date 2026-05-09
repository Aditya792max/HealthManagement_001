const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');
const MedicalRecord = require('../models/MedicalRecord');
const Prescription = require('../models/Prescription');
const Billing = require('../models/Billing');
const asyncHandler = require('../utils/asyncHandler');
const writeAuditLog = require('../utils/auditLogger');

const parseStringArray = (value) => {
  if (Array.isArray(value)) {
    return value;
  }
  if (typeof value === 'string') {
    if (!value.trim()) {
      return [];
    }
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch (_error) {
      return value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }
  return [];
};

const canAccessPatient = (reqUser, patient) => {
  if (reqUser.role === 'admin' || reqUser.role === 'doctor') {
    return true;
  }
  if (reqUser.role === 'patient' && patient.userId.toString() === reqUser._id.toString()) {
    return true;
  }
  return false;
};

const getPatients = asyncHandler(async (req, res) => {
  const query = {};
  if (req.user.role === 'patient') {
    query.userId = req.user._id;
  }
  const patients = await Patient.find(query).populate('userId', 'name email role phone');
  res.status(200).json(patients);
});

const getPatientById = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id).populate('userId', 'name email role phone');
  if (!patient) {
    res.status(404);
    throw new Error('Patient not found');
  }

  if (!canAccessPatient(req.user, patient)) {
    res.status(403);
    throw new Error('Not allowed to access this patient');
  }

  res.status(200).json(patient);
});

const createPatient = asyncHandler(async (req, res) => {
  const payload = {
    userId: req.user.role === 'patient' ? req.user._id : req.body.userId,
    age: req.body.age,
    gender: req.body.gender,
    bloodGroup: req.body.bloodGroup,
    address: req.body.address,
    emergencyContact: req.body.emergencyContact,
    allergies: parseStringArray(req.body.allergies),
    chronicConditions: parseStringArray(req.body.chronicConditions),
    insuranceInfo: req.body.insuranceInfo,
    height: req.body.height,
    weight: req.body.weight,
  };

  if (!payload.userId) {
    res.status(400);
    throw new Error('userId is required');
  }

  const existing = await Patient.findOne({ userId: payload.userId });
  if (existing) {
    res.status(409);
    throw new Error('Patient profile already exists for this user');
  }

  const patient = await Patient.create(payload);

  await writeAuditLog({
    actorId: req.user._id,
    action: 'patient.create',
    entity: 'Patient',
    entityId: patient._id.toString(),
  });

  res.status(201).json(patient);
});

const updatePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) {
    res.status(404);
    throw new Error('Patient not found');
  }

  if (!canAccessPatient(req.user, patient)) {
    res.status(403);
    throw new Error('Not allowed to update this patient');
  }

  const updatableFields = [
    'age',
    'gender',
    'bloodGroup',
    'address',
    'emergencyContact',
    'insuranceInfo',
    'height',
    'weight',
  ];
  updatableFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      patient[field] = req.body[field];
    }
  });
  if (req.body.allergies !== undefined) {
    patient.allergies = parseStringArray(req.body.allergies);
  }
  if (req.body.chronicConditions !== undefined) {
    patient.chronicConditions = parseStringArray(req.body.chronicConditions);
  }

  await patient.save();

  await writeAuditLog({
    actorId: req.user._id,
    action: 'patient.update',
    entity: 'Patient',
    entityId: patient._id.toString(),
  });

  res.status(200).json(patient);
});

const deletePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) {
    res.status(404);
    throw new Error('Patient not found');
  }

  await patient.deleteOne();

  await writeAuditLog({
    actorId: req.user._id,
    action: 'patient.delete',
    entity: 'Patient',
    entityId: req.params.id,
  });

  res.status(200).json({ message: 'Patient deleted' });
});

const getPatientHistory = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id).populate('userId', 'name email role phone');
  if (!patient) {
    res.status(404);
    throw new Error('Patient not found');
  }
  if (!canAccessPatient(req.user, patient)) {
    res.status(403);
    throw new Error('Not allowed to view patient history');
  }

  const appointments = await Appointment.find({ patientId: patient._id })
    .populate('doctorId')
    .sort({ scheduledAt: -1 });
  const records = await MedicalRecord.find({ patientId: patient._id }).sort({ createdAt: -1 });
  const prescriptions = await Prescription.find({ patientId: patient._id }).sort({ createdAt: -1 });
  const appointmentIds = appointments.map((item) => item._id);
  const billing = await Billing.find({ appointmentId: { $in: appointmentIds } });

  res.status(200).json({
    patient,
    appointments,
    records,
    prescriptions,
    billing,
  });
});

module.exports = {
  getPatients,
  getPatientById,
  createPatient,
  updatePatient,
  deletePatient,
  getPatientHistory,
};
