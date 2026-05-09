const MedicalRecord = require('../models/MedicalRecord');
const Patient = require('../models/Patient');
const asyncHandler = require('../utils/asyncHandler');
const writeAuditLog = require('../utils/auditLogger');

const parseArray = (value) => {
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

const parseObject = (value) => {
  if (!value) {
    return {};
  }
  if (typeof value === 'object') {
    return value;
  }
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch (_error) {
      return {};
    }
  }
  return {};
};

const ensurePatientAccess = async (user, patientId) => {
  if (user.role !== 'patient') {
    return true;
  }
  const patient = await Patient.findById(patientId);
  return patient && patient.userId.toString() === user._id.toString();
};

const getPatientRecords = asyncHandler(async (req, res) => {
  const patientId = req.params.id;
  const allowed = await ensurePatientAccess(req.user, patientId);
  if (!allowed) {
    res.status(403);
    throw new Error('Not allowed to view these records');
  }

  const records = await MedicalRecord.find({ patientId }).sort({ createdAt: -1 });
  res.status(200).json(records);
});

const createRecordForPatient = asyncHandler(async (req, res) => {
  const patientId = req.params.id;
  const patient = await Patient.findById(patientId);
  if (!patient) {
    res.status(404);
    throw new Error('Patient not found');
  }

  const filePaths = (req.files || []).map((file) => file.path.replace(/\\/g, '/'));
  const record = await MedicalRecord.create({
    patientId,
    diagnosis: req.body.diagnosis,
    symptoms: parseArray(req.body.symptoms),
    testResults: parseArray(req.body.testResults),
    attachments: filePaths,
    vitalData: parseObject(req.body.vitalData),
    createdBy: req.user._id,
  });

  await writeAuditLog({
    actorId: req.user._id,
    action: 'record.create',
    entity: 'MedicalRecord',
    entityId: record._id.toString(),
    metadata: { patientId },
  });

  res.status(201).json(record);
});

const updateRecord = asyncHandler(async (req, res) => {
  const record = await MedicalRecord.findById(req.params.id);
  if (!record) {
    res.status(404);
    throw new Error('Medical record not found');
  }

  if (req.body.diagnosis !== undefined) {
    record.diagnosis = req.body.diagnosis;
  }
  if (req.body.symptoms !== undefined) {
    record.symptoms = parseArray(req.body.symptoms);
  }
  if (req.body.testResults !== undefined) {
    record.testResults = parseArray(req.body.testResults);
  }
  if (req.body.vitalData !== undefined) {
    record.vitalData = parseObject(req.body.vitalData);
  }
  if (req.files && req.files.length > 0) {
    const newAttachments = req.files.map((file) => file.path.replace(/\\/g, '/'));
    record.attachments = [...record.attachments, ...newAttachments];
  }

  await record.save();

  await writeAuditLog({
    actorId: req.user._id,
    action: 'record.update',
    entity: 'MedicalRecord',
    entityId: record._id.toString(),
  });

  res.status(200).json(record);
});

const deleteRecordUpload = asyncHandler(async (req, res) => {
  const record = await MedicalRecord.findById(req.params.id);
  if (!record) {
    res.status(404);
    throw new Error('Medical record not found');
  }

  const { filename } = req.query;
  if (filename) {
    record.attachments = record.attachments.filter((item) => !item.includes(filename));
  } else {
    record.attachments = [];
  }
  await record.save();

  await writeAuditLog({
    actorId: req.user._id,
    action: 'record.delete_upload',
    entity: 'MedicalRecord',
    entityId: record._id.toString(),
    metadata: { filename: filename || 'all' },
  });

  res.status(200).json({ message: 'Attachment reference removed', record });
});

const downloadRecord = asyncHandler(async (req, res) => {
  const record = await MedicalRecord.findById(req.params.id).populate({
    path: 'patientId',
    populate: { path: 'userId', select: 'name email' },
  });

  if (!record) {
    res.status(404);
    throw new Error('Medical record not found');
  }

  const allowed = await ensurePatientAccess(req.user, record.patientId._id);
  if (!allowed) {
    res.status(403);
    throw new Error('Not allowed to download this record');
  }

  res.status(200).json({
    record,
    download: {
      type: 'metadata',
      note: 'File storage metadata is returned; attachments are available via /uploads static path.',
      attachments: record.attachments.map((item) => `/${item}`),
    },
  });
});

module.exports = {
  getPatientRecords,
  createRecordForPatient,
  updateRecord,
  deleteRecordUpload,
  downloadRecord,
};
