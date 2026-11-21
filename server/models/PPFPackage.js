const mongoose = require('mongoose');

const ppfPackageSchema = new mongoose.Schema(
  {
    vehicleTier: { type: String },
    filmType: { type: String },
    warrantyYears: { type: Number },
    price: { type: Number },
    features: [{ type: String }],
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.PPFPackage || mongoose.model('PPFPackage', ppfPackageSchema);
