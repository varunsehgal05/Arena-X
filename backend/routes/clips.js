const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { VideoPost } = require('../models/index');
const { getBufferFromDataUri, validateMagicBytes } = require('../utils/fileValidator');

// @desc    Get all clips
// @route   GET /api/clips
// @access  Public
router.get('/', async (req, res, next) => {
  try {
    const clips = await VideoPost.find()
      .populate('author', 'name username tag avatar')
      .populate('comments.author', 'name username tag avatar')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: clips.length, data: clips });
  } catch (err) {
    next(err);
  }
});

// @desc    Create a new clip
// @route   POST /api/clips
// @access  Private
router.post('/', protect, async (req, res, next) => {
  try {
    const { title, videoUrl } = req.body;
    if (!title || !videoUrl) {
      return res.status(400).json({ success: false, message: 'Please provide title and video url' });
    }

    const fileData = getBufferFromDataUri(videoUrl);
    if (fileData) {
      const isValid = validateMagicBytes(fileData.buffer, ['mp4']);
      if (!isValid) {
        return res.status(400).json({ success: false, message: 'Invalid file signature. Only MP4 videos are allowed.' });
      }
    }


    const clip = await VideoPost.create({
      author: req.user._id,
      title,
      videoUrl,
      likes: [],
      dislikes: [],
      comments: [],
      reports: []
    });

    const populated = await VideoPost.findById(clip._id)
      .populate('author', 'name username tag avatar');

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
});

// @desc    Toggle like on a clip
// @route   POST /api/clips/:id/like
// @access  Private
router.post('/:id/like', protect, async (req, res, next) => {
  try {
    const clip = await VideoPost.findById(req.params.id);
    if (!clip) return res.status(404).json({ success: false, message: 'Clip not found' });

    const userId = req.user._id.toString();
    const likes = (clip.likes || []).map(id => id.toString());
    const dislikes = (clip.dislikes || []).map(id => id.toString());

    if (likes.includes(userId)) {
      // Unlike
      clip.likes = likes.filter(id => id !== userId);
    } else {
      // Like and remove dislike
      clip.likes = [...likes, userId];
      clip.dislikes = dislikes.filter(id => id !== userId);
    }

    await clip.save();
    res.json({ success: true, likesCount: clip.likes.length, dislikesCount: clip.dislikes.length, likes: clip.likes, dislikes: clip.dislikes });
  } catch (err) {
    next(err);
  }
});

// @desc    Toggle dislike on a clip
// @route   POST /api/clips/:id/dislike
// @access  Private
router.post('/:id/dislike', protect, async (req, res, next) => {
  try {
    const clip = await VideoPost.findById(req.params.id);
    if (!clip) return res.status(404).json({ success: false, message: 'Clip not found' });

    const userId = req.user._id.toString();
    const likes = (clip.likes || []).map(id => id.toString());
    const dislikes = (clip.dislikes || []).map(id => id.toString());

    if (dislikes.includes(userId)) {
      // Remove dislike
      clip.dislikes = dislikes.filter(id => id !== userId);
    } else {
      // Dislike and remove like
      clip.dislikes = [...dislikes, userId];
      clip.likes = likes.filter(id => id !== userId);
    }

    await clip.save();
    res.json({ success: true, likesCount: clip.likes.length, dislikesCount: clip.dislikes.length, likes: clip.likes, dislikes: clip.dislikes });
  } catch (err) {
    next(err);
  }
});

// @desc    Report a clip
// @route   POST /api/clips/:id/report
// @access  Private
router.post('/:id/report', protect, async (req, res, next) => {
  try {
    const { reason } = req.body;
    if (!reason) return res.status(400).json({ success: false, message: 'Reason is required to report' });

    const clip = await VideoPost.findById(req.params.id);
    if (!clip) return res.status(404).json({ success: false, message: 'Clip not found' });

    const alreadyReported = (clip.reports || []).some(
      r => r.reporter.toString() === req.user._id.toString()
    );

    if (alreadyReported) {
      return res.status(400).json({ success: false, message: 'You have already reported this clip' });
    }

    clip.reports.push({
      reporter: req.user._id,
      reason,
      createdAt: new Date()
    });

    await clip.save();
    res.json({ success: true, message: 'Clip reported successfully', data: clip });
  } catch (err) {
    next(err);
  }
});

// @desc    Delete a clip
// @route   DELETE /api/clips/:id
// @access  Private (Author or Admin/Sub-Admin)
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const clip = await VideoPost.findById(req.params.id);
    if (!clip) return res.status(404).json({ success: false, message: 'Clip not found' });

    const isAuthor = clip.author.toString() === req.user._id.toString();
    const isAdmin = ['admin', 'sub_admin'].includes(req.user.role);

    if (!isAuthor && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this clip' });
    }

    await VideoPost.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Clip deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
