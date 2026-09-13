const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { Report } = require('../models/index');
const User = require('../models/User');
const mongoose = require('mongoose');

// @desc    Submit a new dispute / toxicity report
// @route   POST /api/reports
// @access  Private
router.post('/', protect, async (req, res, next) => {
  try {
    const { reportedId, type, description, tournamentId } = req.body;

    let finalReportedId = null;

    if (reportedId) {
      if (mongoose.Types.ObjectId.isValid(reportedId)) {
        finalReportedId = reportedId;
      } else {
        // Try searching by tag or username
        const targetUser = await User.findOne({
          $or: [{ tag: reportedId }, { username: reportedId }]
        });
        if (targetUser) finalReportedId = targetUser._id;
        else return res.status(404).json({ success: false, message: 'Player tag or username not found in database.' });
      }
    }

    let finalTournamentId = null;
    if (tournamentId && mongoose.Types.ObjectId.isValid(tournamentId)) {
      finalTournamentId = tournamentId;
    }

    const report = await Report.create({
      reporter: req.user._id,
      reported: finalReportedId,
      type,
      description,
      tournamentRef: finalTournamentId,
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
