const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getTournaments, getTournament, createTournament, joinTournament, sendRoomCode, updateTournament, leaveTournament } = require('../controllers/tournamentController');

router.get('/', getTournaments);
router.get('/:id', getTournament);
router.post('/', protect, authorize('host', 'admin'), createTournament);
router.post('/:id/join', protect, joinTournament);
router.post('/:id/leave', protect, leaveTournament);
router.post('/:id/room-code', protect, sendRoomCode);
router.patch('/:id', protect, authorize('host', 'admin', 'sub_admin'), updateTournament);

module.exports = router;
