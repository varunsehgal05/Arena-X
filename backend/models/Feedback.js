const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['feature', 'bug', 'improvement', 'other'], default: 'improvement' },
    content: { type: String, required: true },
    status: { type: String, enum: ['pending', 'in_progress', 'completed', 'resolved'], default: 'pending' },
    adminResponse: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Feedback', feedbackSchema);
