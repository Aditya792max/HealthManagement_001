const mongoose = require('mongoose');

const billingSchema = new mongoose.Schema(
  {
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      required: true,
      unique: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    tax: {
      type: Number,
      default: 0,
      min: 0,
    },
    total: {
      type: Number,
      min: 0,
    },
    paymentMode: {
      type: String,
      enum: ['cash', 'card', 'upi', 'insurance', 'online'],
      default: 'online',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    transactionId: {
      type: String,
      default: '',
    },
    paidAt: {
      type: Date,
    },
  },
  { timestamps: true },
);

billingSchema.pre('validate', function calcTotal(next) {
  this.total = Number(this.amount || 0) + Number(this.tax || 0);
  next();
});

module.exports = mongoose.model('Billing', billingSchema);
