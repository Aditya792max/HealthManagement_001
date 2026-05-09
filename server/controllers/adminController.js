const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const AuditLog = require('../models/AuditLog');
const asyncHandler = require('../utils/asyncHandler');
const writeAuditLog = require('../utils/auditLogger');

const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['patient', 'doctor', 'admin'].includes(role)) {
    res.status(400);
    throw new Error('role must be one of patient, doctor, admin');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  user.role = role;
  await user.save();

  await writeAuditLog({
    actorId: req.user._id,
    action: 'admin.update_user_role',
    entity: 'User',
    entityId: user._id.toString(),
    metadata: { role },
  });

  res.status(200).json({
    message: 'User role updated',
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  if (user._id.toString() === req.user._id.toString()) {
    res.status(400);
    throw new Error('Admin cannot delete own account');
  }

  await Patient.deleteOne({ userId: user._id });
  await Doctor.deleteOne({ userId: user._id });
  await user.deleteOne();

  await writeAuditLog({
    actorId: req.user._id,
    action: 'admin.delete_user',
    entity: 'User',
    entityId: req.params.id,
  });

  res.status(200).json({ message: 'User and related profile deleted' });
});

const getAuditLogs = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    AuditLog.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('actorId', 'name email role'),
    AuditLog.countDocuments(),
  ]);

  res.status(200).json({
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    logs,
  });
});

module.exports = {
  updateUserRole,
  deleteUser,
  getAuditLogs,
};
