const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Feedback = require('../models/Feedback');

// Public visible notice board
router.get('/', async (req, res) => {
    try {
        const feedbacks = await Feedback.find()
            .populate('user', 'name username avatar role')
            .sort({ createdAt: -1 });
        res.json({ success: true, data: feedbacks });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Post a new feedback/notice
router.post('/', protect, async (req, res) => {
    try {
        const { content, type } = req.body;
        if (!content) return res.status(400).json({ success: false, message: 'Message content is required.' });

        let feedback = await Feedback.create({
            user: req.user.id,
            type: type || 'improvement',
            content
        });

        feedback = await Feedback.findById(feedback._id).populate('user', 'name username avatar role');
        res.status(201).json({ success: true, data: feedback });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Update status (Admin only)
router.patch('/:id/status', protect, async (req, res) => {
    try {
        // Basic admin check logic inside the route if authorize middleware is tricky
        if (req.user.role !== 'admin' && req.user.role !== 'owner') {
            return res.status(403).json({ success: false, message: 'Not authorized for this action' });
        }

        const { status, adminResponse } = req.body;
        const updatePayload = {};
        if (status) updatePayload.status = status;
        if (adminResponse !== undefined) updatePayload.adminResponse = adminResponse;

        const feedback = await Feedback.findByIdAndUpdate(req.params.id, updatePayload, { new: true })
            .populate('user', 'name username avatar role');

        if (!feedback) return res.status(404).json({ success: false, message: 'Notice not found' });

        res.json({ success: true, data: feedback });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.delete('/:id', protect, async (req, res) => {
    try {
        if (req.user.role !== 'admin' && req.user.role !== 'owner') {
            return res.status(403).json({ success: false, message: 'Not authorized for this action' });
        }
        await Feedback.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: 'Notice deleted' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;
