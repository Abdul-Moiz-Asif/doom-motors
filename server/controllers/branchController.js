const mongoose = require('mongoose');
const Branch = require('../models/Branch');
const PPFPackage = require('../models/PPFPackage');

async function getBranches(req, res) {
  const filter = {};
  if (req.query.city) filter.city = req.query.city;
  if (req.query.type) filter.type = req.query.type;
  const branches = await Branch.find(filter).sort({ city: 1, name: 1 });
  return res.json({ branches });
}

async function createBranch(req, res) {
  const branch = await Branch.create(req.body);
  return res.status(201).json({ branch });
}

async function deleteBranch(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid branch ID' });
  }
  const branch = await Branch.findByIdAndDelete(req.params.id);
  if (!branch) return res.status(404).json({ message: 'Branch not found' });
  return res.json({ message: 'Branch deleted' });
}

async function getPPFPackages(req, res) {
  const packages = await PPFPackage.find().sort({ vehicleTier: 1, price: 1 });
  return res.json({ packages });
}

async function createPPFPackage(req, res) {
  const packageDetails = await PPFPackage.create(req.body);
  return res.status(201).json({ package: packageDetails });
}

async function deletePPFPackage(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid PPF package ID' });
  }
  const packageDetails = await PPFPackage.findByIdAndDelete(req.params.id);
  if (!packageDetails) return res.status(404).json({ message: 'PPF package not found' });
  return res.json({ message: 'PPF package deleted' });
}

module.exports = {
  getBranches,
  createBranch,
  deleteBranch,
  getPPFPackages,
  createPPFPackage,
  deletePPFPackage,
};
