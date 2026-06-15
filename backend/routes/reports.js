const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { Report } = require('../models/index');

// @desc    Submit a new dispute / toxicity report
// @route   POST /api/reports
// @access  Private
router.post('/', protect, async (req, res, next) => {
  try {
    const { reportedId, type, description, tournamentId } = req.body;
    
    const report = await Report.create({
      reporter: req.user._id,
      reported: reportedId || null,
      type,
      description,
      tournamentRef: tournamentId || null,
      status: 'pending',
    });

    res.status(201).json({
      success: true,
      data: report,
    });
  } catch (err) {
    next(err);
  }
});

// @desc    Get user's own submitted reports
// @route   GET /api/reports
// @access  Private
router.get('/', protect, async (req, res, next) => {
  try {
    const reports = await Report.find({ reporter: req.user._id })
      .populate('reported', 'name tag')
      .populate('tournamentRef', 'title')
      .sort('-createdAt');

    res.json({
      success: true,
      count: reports.length,
      data: reports,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
