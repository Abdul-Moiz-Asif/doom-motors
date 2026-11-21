const mongoose = require('mongoose');
const DemandRequest = require('../models/DemandRequest');

async function createDemandRequest(req, res) {
  const fields = ['customerName', 'phone', 'email', 'carMake', 'carModel', 'carYear', 'productNeeded'];
  const data = Object.fromEntries(
    Object.entries(req.body || {}).filter(([field]) => fields.includes(field))
  );
  const request = await DemandRequest.create(data);
  return res.status(201).json({ request });
}

async function getDemandRequests(req, res) {
  const requests = await DemandRequest.find().sort({ createdAt: -1 });
  return res.json({ requests });
}

async function updateDemandRequest(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid demand request ID' });
  }
  const allowedFields = ['customerName', 'phone', 'email', 'carMake', 'carModel', 'carYear', 'productNeeded', 'status'];
  const updates = Object.fromEntries(
    Object.entries(req.body || {}).filter(([field]) => allowedFields.includes(field))
  );
  const request = await DemandRequest.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!request) return res.status(404).json({ message: 'Demand request not found' });
  return res.json({ request });
}

module.exports = { createDemandRequest, getDemandRequests, updateDemandRequest };
