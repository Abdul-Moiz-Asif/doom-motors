const express = require('express');
const {
  getBranches,
  createBranch,
  deleteBranch,
  getPPFPackages,
  createPPFPackage,
  deletePPFPackage,
} = require('../controllers/branchController');
const { adminOnly, protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', getBranches);
router.post('/', protect, adminOnly, createBranch);
router.delete('/:id', protect, adminOnly, deleteBranch);

const ppfRouter = express.Router();
ppfRouter.get('/', getPPFPackages);
ppfRouter.post('/', protect, adminOnly, createPPFPackage);
ppfRouter.delete('/:id', protect, adminOnly, deletePPFPackage);

module.exports = { branchRoutes: router, ppfRoutes: ppfRouter };
