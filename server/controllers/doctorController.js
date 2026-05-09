const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const asyncHandler = require('../utils/asyncHandler');
const writeAuditLog = require('../utils/auditLogger');

const parseAvailability = (value) => {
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

const parseQualifications = (value) => {
  if (Array.isArray(value)) {
    return value;
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const getDoctors = asyncHandler(async (req, res) => {
  const query = {};
  if (req.user.role === 'doctor') {
    query.userId = req.user._id;
  }
  const doctors = await Doctor.find(query).populate('userId', 'name email role phone');
  res.status(200).json(doctors);
});

const getDoctorById = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id).populate('userId', 'name email role phone');
  if (!doctor) {
    res.status(404);
    throw new Error('Doctor not found');
  }
  res.status(200).json(doctor);
});

const createDoctor = asyncHandler(async (req, res) => {
  const payload = {
    userId: req.user.role === 'doctor' ? req.user._id : req.body.userId,
    specialization: req.body.specialization,
    licenseNumber: req.body.licenseNumber,
    experienceYears: req.body.experienceYears || 0,
    qualifications: parseQualifications(req.body.qualifications),
    availability: parseAvailability(req.body.availability),
    consultationFee: req.body.consultationFee || 0,
    rating: req.body.rating || 0,
  };

  if (!payload.userId || !payload.specialization || !payload.licenseNumber) {
    res.status(400);
    throw new Error('userId, specialization and licenseNumber are required');
  }

  const existing = await Doctor.findOne({
    $or: [{ userId: payload.userId }, { licenseNumber: payload.licenseNumber }],
  });
  if (existing) {
    res.status(409);
    throw new Error('Doctor profile already exists for this user/license');
  }

  const doctor = await Doctor.create(payload);

  await writeAuditLog({
    actorId: req.user._id,
    action: 'doctor.create',
    entity: 'Doctor',
    entityId: doctor._id.toString(),
  });

  res.status(201).json(doctor);
});

const updateDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) {
    res.status(404);
    throw new Error('Doctor not found');
  }

  if (req.user.role === 'doctor' && doctor.userId.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Not allowed to update this doctor profile');
  }

  const fields = ['specialization', 'licenseNumber', 'experienceYears', 'consultationFee', 'rating'];
  fields.forEach((field) => {
    if (req.body[field] !== undefined) {
      doctor[field] = req.body[field];
    }
  });
  if (req.body.qualifications !== undefined) {
    doctor.qualifications = parseQualifications(req.body.qualifications);
  }
  if (req.body.availability !== undefined) {
    doctor.availability = parseAvailability(req.body.availability);
  }

  await doctor.save();

  await writeAuditLog({
    actorId: req.user._id,
    action: 'doctor.update',
    entity: 'Doctor',
    entityId: doctor._id.toString(),
  });

  res.status(200).json(doctor);
});

const deleteDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) {
    res.status(404);
    throw new Error('Doctor not found');
  }
  await doctor.deleteOne();

  await writeAuditLog({
    actorId: req.user._id,
    action: 'doctor.delete',
    entity: 'Doctor',
    entityId: req.params.id,
  });

  res.status(200).json({ message: 'Doctor profile deleted' });
});

const getDoctorSchedule = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id).populate('userId', 'name email role phone');
  if (!doctor) {
    res.status(404);
    throw new Error('Doctor not found');
  }

  if (req.user.role === 'doctor' && doctor.userId.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Not allowed to view this schedule');
  }

  const schedule = await Appointment.find({
    doctorId: doctor._id,
    scheduledAt: { $gte: new Date() },
  })
    .populate('patientId')
    .sort({ scheduledAt: 1 });

  res.status(200).json({ doctor, schedule });
});

module.exports = {
  getDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor,
  getDoctorSchedule,
};
