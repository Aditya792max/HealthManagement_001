const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const asyncHandler = require('../utils/asyncHandler');
const writeAuditLog = require('../utils/auditLogger');

const getRoleScopedFilter = async (user) => {
  if (user.role === 'patient') {
    const patient = await Patient.findOne({ userId: user._id });
    if (!patient) {
      throw new Error('Patient profile not found for current user');
    }
    return { patientId: patient._id };
  }
  if (user.role === 'doctor') {
    const doctor = await Doctor.findOne({ userId: user._id });
    if (!doctor) {
      throw new Error('Doctor profile not found for current user');
    }
    return { doctorId: doctor._id };
  }
  return {};
};

const validateAppointmentAccess = async (user, appointment) => {
  if (user.role === 'admin') {
    return true;
  }
  if (user.role === 'patient') {
    const patient = await Patient.findOne({ userId: user._id });
    return patient && appointment.patientId.toString() === patient._id.toString();
  }
  if (user.role === 'doctor') {
    const doctor = await Doctor.findOne({ userId: user._id });
    return doctor && appointment.doctorId.toString() === doctor._id.toString();
  }
  return false;
};

const getAppointments = asyncHandler(async (req, res) => {
  const scopedFilter = await getRoleScopedFilter(req.user);
  const query = {
    ...scopedFilter,
  };

  if (req.query.status) {
    query.status = req.query.status;
  }
  if (req.query.patientId && req.user.role === 'admin') {
    query.patientId = req.query.patientId;
  }
  if (req.query.doctorId && req.user.role === 'admin') {
    query.doctorId = req.query.doctorId;
  }

  const appointments = await Appointment.find(query)
    .populate({
      path: 'patientId',
      populate: { path: 'userId', select: 'name email phone' },
    })
    .populate({
      path: 'doctorId',
      populate: { path: 'userId', select: 'name email phone' },
    })
    .sort({ scheduledAt: 1 });

  res.status(200).json(appointments);
});

const getAppointmentById = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id)
    .populate({
      path: 'patientId',
      populate: { path: 'userId', select: 'name email phone' },
    })
    .populate({
      path: 'doctorId',
      populate: { path: 'userId', select: 'name email phone' },
    });

  if (!appointment) {
    res.status(404);
    throw new Error('Appointment not found');
  }

  const allowed = await validateAppointmentAccess(req.user, appointment);
  if (!allowed) {
    res.status(403);
    throw new Error('Not allowed to access this appointment');
  }

  res.status(200).json(appointment);
});

const bookAppointment = asyncHandler(async (req, res) => {
  let { patientId } = req.body;
  const { doctorId, scheduledAt, reason = '', notes = '', type = 'offline', meetingLink = '' } =
    req.body;

  if (!doctorId || !scheduledAt) {
    res.status(400);
    throw new Error('doctorId and scheduledAt are required');
  }

  if (req.user.role === 'patient') {
    const ownPatient = await Patient.findOne({ userId: req.user._id });
    if (!ownPatient) {
      res.status(404);
      throw new Error('Your patient profile is not set up');
    }
    patientId = ownPatient._id;
  }

  const patient = await Patient.findById(patientId);
  const doctor = await Doctor.findById(doctorId);
  if (!patient || !doctor) {
    res.status(400);
    throw new Error('Invalid patientId or doctorId');
  }

  if (req.user.role === 'patient' && patient.userId.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Cannot book appointment for another patient');
  }

  const scheduleDate = new Date(scheduledAt);
  if (Number.isNaN(scheduleDate.getTime())) {
    res.status(400);
    throw new Error('Invalid scheduledAt datetime');
  }

  const existing = await Appointment.findOne({
    doctorId,
    scheduledAt: scheduleDate,
    status: 'scheduled',
  });
  if (existing) {
    res.status(409);
    throw new Error('Doctor already has an appointment at this time');
  }

  const appointment = await Appointment.create({
    patientId,
    doctorId,
    scheduledAt: scheduleDate,
    reason,
    notes,
    type,
    meetingLink,
  });

  await writeAuditLog({
    actorId: req.user._id,
    action: 'appointment.book',
    entity: 'Appointment',
    entityId: appointment._id.toString(),
    metadata: { doctorId, patientId },
  });

  res.status(201).json(appointment);
});

const rescheduleAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    res.status(404);
    throw new Error('Appointment not found');
  }

  const allowed = await validateAppointmentAccess(req.user, appointment);
  if (!allowed) {
    res.status(403);
    throw new Error('Not allowed to reschedule this appointment');
  }

  const { scheduledAt } = req.body;
  if (!scheduledAt) {
    res.status(400);
    throw new Error('scheduledAt is required');
  }

  const scheduleDate = new Date(scheduledAt);
  if (Number.isNaN(scheduleDate.getTime())) {
    res.status(400);
    throw new Error('Invalid scheduledAt datetime');
  }

  const conflict = await Appointment.findOne({
    _id: { $ne: appointment._id },
    doctorId: appointment.doctorId,
    scheduledAt: scheduleDate,
    status: 'scheduled',
  });
  if (conflict) {
    res.status(409);
    throw new Error('Doctor already has an appointment at this time');
  }

  appointment.scheduledAt = scheduleDate;
  appointment.status = 'scheduled';
  if (req.body.notes !== undefined) {
    appointment.notes = req.body.notes;
  }
  await appointment.save();

  await writeAuditLog({
    actorId: req.user._id,
    action: 'appointment.reschedule',
    entity: 'Appointment',
    entityId: appointment._id.toString(),
  });

  res.status(200).json(appointment);
});

const cancelAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    res.status(404);
    throw new Error('Appointment not found');
  }

  const allowed = await validateAppointmentAccess(req.user, appointment);
  if (!allowed) {
    res.status(403);
    throw new Error('Not allowed to cancel this appointment');
  }

  appointment.status = 'cancelled';
  if (req.body.notes !== undefined) {
    appointment.notes = req.body.notes;
  }
  await appointment.save();

  await writeAuditLog({
    actorId: req.user._id,
    action: 'appointment.cancel',
    entity: 'Appointment',
    entityId: appointment._id.toString(),
  });

  res.status(200).json({ message: 'Appointment cancelled', appointment });
});

module.exports = {
  getAppointments,
  getAppointmentById,
  bookAppointment,
  rescheduleAppointment,
  cancelAppointment,
};
