// models/Team.js
// One document per team registration. Kept separate from Tournament so a
// tournament with hundreds of registered teams doesn't turn into one giant document.

const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema(
    {
        tournament: { type: mongoose.Schema.Types.ObjectId, ref: 'Tournament', required: true },
        captain: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        name: { type: String, required: true },
        players: [
            {
                user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
                ign: { type: String, required: true }, // in-game name, may differ from platform username
            },
        ],
        paid: { type: Boolean, default: false },
        payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', default: null },
        result: {
            type: String,
            enum: ['pending', 'won', 'lost', 'disqualified'],
            default: 'pending',
        },
        registeredAt: { type: Date, default: Date.now },
    },
    { timestamps: true }
);

teamSchema.index({ tournament: 1 });

module.exports = mongoose.model('Team', teamSchema);
