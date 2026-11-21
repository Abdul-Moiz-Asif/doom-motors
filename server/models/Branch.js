const mongoose = require('mongoose');

const branchSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    city: { type: String, trim: true },
    type: { type: String, enum: ['Accessories', 'PPF & Detailing'] },
    address: { type: String, trim: true },
    hours: { type: String, default: 'Open 10:00 AM – 9:00 PM, all week' },
    phones: [{ type: String }],
    whatsapp: { type: String },
    mapUrl: { type: String },
    image: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Branch || mongoose.model('Branch', branchSchema);
