const Billing = require('../models/Billing');
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const asyncHandler = require('../utils/asyncHandler');
const writeAuditLog = require('../utils/auditLogger');

const getBillingById = asyncHandler(async (req, res) => {
  const billing = await Billing.findById(req.params.id).populate({
    path: 'appointmentId',
    populate: [{ path: 'patientId' }, { path: 'doctorId' }],
  });

  if (!billing) {
    res.status(404);
    throw new Error('Billing record not found');
  }

  if (req.user.role === 'patient') {
    const patient = await Patient.findOne({ userId: req.user._id });
    const ownsBilling =
      patient && billing.appointmentId?.patientId?._id?.toString() === patient._id.toString();
    if (!ownsBilling) {
      res.status(403);
      throw new Error('Not allowed to view this billing record');
    }
  }

  res.status(200).json(billing);
});

const createBilling = asyncHandler(async (req, res) => {
  const { appointmentId, amount, tax = 0, paymentMode = 'online' } = req.body;
  if (!appointmentId || amount === undefined) {
    res.status(400);
    throw new Error('appointmentId and amount are required');
  }

  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    res.status(404);
    throw new Error('Appointment not found');
  }

  const existingBilling = await Billing.findOne({ appointmentId });
  if (existingBilling) {
    res.status(409);
    throw new Error('Billing already exists for this appointment');
  }

  const billing = await Billing.create({
    appointmentId,
    amount: Number(amount),
    tax: Number(tax),
    paymentMode,
    paymentStatus: 'pending',
  });

  await writeAuditLog({
    actorId: req.user._id,
    action: 'billing.create',
    entity: 'Billing',
    entityId: billing._id.toString(),
    metadata: { appointmentId },
  });

  res.status(201).json(billing);
});

const payBilling = asyncHandler(async (req, res) => {
  const billing = await Billing.findById(req.params.id).populate({
    path: 'appointmentId',
    populate: { path: 'patientId' },
  });
  if (!billing) {
    res.status(404);
    throw new Error('Billing record not found');
  }

  if (req.user.role === 'patient') {
    const patient = await Patient.findOne({ userId: req.user._id });
    const ownsBilling =
      patient && billing.appointmentId?.patientId?._id?.toString() === patient._id.toString();
    if (!ownsBilling) {
      res.status(403);
      throw new Error('Not allowed to pay this billing record');
    }
  }

  billing.paymentStatus = 'paid';
  billing.paymentMode = req.body.paymentMode || billing.paymentMode;
  billing.transactionId = req.body.transactionId || billing.transactionId || '';
  billing.paidAt = new Date();
  await billing.save();

  await writeAuditLog({
    actorId: req.user._id,
    action: 'billing.pay',
    entity: 'Billing',
    entityId: billing._id.toString(),
  });

  res.status(200).json(billing);
});

const getBillingReports = asyncHandler(async (_req, res) => {
  const summary = await Billing.aggregate([
    {
      $group: {
        _id: '$paymentStatus',
        totalAmount: { $sum: '$total' },
        count: { $sum: 1 },
      },
    },
  ]);

  const monthlyRevenue = await Billing.aggregate([
    {
      $match: {
        paymentStatus: 'paid',
      },
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
        },
        revenue: { $sum: '$total' },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  res.status(200).json({
    summary,
    monthlyRevenue,
  });
});

module.exports = {
  getBillingById,
  createBilling,
  payBilling,
  getBillingReports,
};
