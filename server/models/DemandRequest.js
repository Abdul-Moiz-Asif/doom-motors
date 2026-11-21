const mongoose = require('mongoose');

const demandRequestSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true },
    carMake: { type: String, required: true, trim: true },
    carModel: { type: String, required: true, trim: true },
    carYear: { type: String, trim: true },
    productNeeded: { type: String, required: true, trim: true },
    status: { type: String, enum: ['Open', 'Sourced', 'Closed'], default: 'Open' },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.DemandRequest || mongoose.model('DemandRequest', demandRequestSchema);
