const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { 
  getTournaments, 
  getTournament, 
  createTournament, 
  joinTournament, 
  sendRoomCode, 
  updateTournament, 
  leaveTournament,
  bookCommentary,
  getCommentaryBookings,
  getMyCommentaryBookings,
  acceptCommentaryBooking,
  rejectCommentaryBooking
} = require('../controllers/tournamentController');

router.get('/', getTournaments);
router.get('/creator/my-bookings', protect, getMyCommentaryBookings);
router.get('/:id', getTournament);
router.post('/', protect, authorize('host', 'admin'), createTournament);
router.post('/:id/join', protect, joinTournament);
router.post('/:id/leave', protect, leaveTournament);
router.post('/:id/room-code', protect, sendRoomCode);
router.patch('/:id', protect, authorize('host', 'admin', 'sub_admin'), updateTournament);

router.post('/:id/book-commentary', protect, bookCommentary);
router.get('/:id/commentary-bookings', protect, getCommentaryBookings);
router.post('/commentary-bookings/:bookingId/accept', protect, acceptCommentaryBooking);
router.post('/commentary-bookings/:bookingId/reject', protect, rejectCommentaryBooking);

module.exports = router;
