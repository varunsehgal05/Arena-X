const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');

// ========== USER ROUTES ==========
router.get('/', protect, paymentController.getUserPayments);
router.post('/withdraw', protect, paymentController.submitWithdrawal);

// ========== ADMIN ROUTES ==========
router.get('/queue', protect, authorize('admin', 'sub_admin'), paymentController.getAdminQueue);
router.post('/admin/withdraw/approve', protect, authorize('admin', 'sub_admin'), paymentController.adminApproveWithdrawal);
router.post('/admin/withdraw/reject', protect, authorize('admin', 'sub_admin'), paymentController.adminRejectWithdrawal);
router.post('/admin/withdraw/reject', protect, authorize('admin', 'sub_admin'), paymentController.adminRejectWithdrawal);

module.exports = router;
