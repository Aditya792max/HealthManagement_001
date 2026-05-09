const Prescription = require('../models/Prescription');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const asyncHandler = require('../utils/asyncHandler');
const writeAuditLog = require('../utils/auditLogger');

const parseMedications = (value) => {
  if (Array.isArray(value)) {
    return value;
  }
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch (_error) {
      return [];
    }
  }
  return [];
};

const canAccessPrescription = async (user, prescription) => {
  if (user.role === 'admin') {
    return true;
  }
  if (user.role === 'doctor') {
    const doctor = await Doctor.findOne({ userId: user._id });
    return doctor && prescription.doctorId.toString() === doctor._id.toString();
  }
  if (user.role === 'patient') {
    const patient = await Patient.findOne({ userId: user._id });
    return patient && prescription.patientId.toString() === patient._id.toString();
  }
  return false;
};

const getPrescriptionById = asyncHandler(async (req, res) => {
  const prescription = await Prescription.findById(req.params.id)
    .populate('patientId')
    .populate('doctorId');

  if (!prescription) {
    res.status(404);
    throw new Error('Prescription not found');
  }

  const allowed = await canAccessPrescription(req.user, prescription);
  if (!allowed) {
    res.status(403);
    throw new Error('Not allowed to access this prescription');
  }

  res.status(200).json(prescription);
});

const getPatientPrescriptions = asyncHandler(async (req, res) => {
  const { patientId } = req.params;
  if (req.user.role === 'patient') {
    const patient = await Patient.findOne({ userId: req.user._id });
    if (!patient || patient._id.toString() !== patientId) {
      res.status(403);
      throw new Error('Not allowed to access these prescriptions');
    }
  }
  const prescriptions = await Prescription.find({ patientId }).populate('doctorId').sort({ createdAt: -1 });
  res.status(200).json(prescriptions);
});

const createPrescription = asyncHandler(async (req, res) => {
  let { doctorId } = req.body;
  const { patientId, appointmentId, medications, notes = '', validUntil } = req.body;

  if (req.user.role === 'doctor') {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) {
      res.status(404);
      throw new Error('Doctor profile not found');
    }
    doctorId = doctor._id;
  }

  if (!patientId || !doctorId) {
    res.status(400);
    throw new Error('patientId and doctorId are required');
  }

  const meds = parseMedications(medications);
  if (meds.length === 0) {
    res.status(400);
    throw new Error('At least one medication is required');
  }

  const prescription = await Prescription.create({
    patientId,
    doctorId,
    appointmentId,
    medications: meds,
    notes,
    validUntil,
  });

  await writeAuditLog({
    actorId: req.user._id,
    action: 'prescription.create',
    entity: 'Prescription',
    entityId: prescription._id.toString(),
  });

  res.status(201).json(prescription);
});

const updatePrescription = asyncHandler(async (req, res) => {
  const prescription = await Prescription.findById(req.params.id);
  if (!prescription) {
    res.status(404);
    throw new Error('Prescription not found');
  }

  const allowed = await canAccessPrescription(req.user, prescription);
  if (!allowed || req.user.role === 'patient') {
    res.status(403);
    throw new Error('Not allowed to update this prescription');
  }

  if (req.body.medications !== undefined) {
    const meds = parseMedications(req.body.medications);
    if (meds.length === 0) {
      res.status(400);
      throw new Error('At least one medication is required');
    }
    prescription.medications = meds;
  }
  if (req.body.notes !== undefined) {
    prescription.notes = req.body.notes;
  }
  if (req.body.validUntil !== undefined) {
    prescription.validUntil = req.body.validUntil;
  }

  await prescription.save();

  await writeAuditLog({
    actorId: req.user._id,
    action: 'prescription.update',
    entity: 'Prescription',
    entityId: prescription._id.toString(),
  });

  res.status(200).json(prescription);
});

module.exports = {
  getPrescriptionById,
  getPatientPrescriptions,
  createPrescription,
  updatePrescription,
};
