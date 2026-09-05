const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { verifyToken, verifyAdmin } = require('../middleware/auth');

// ========== USER ROUTES ==========
router.get('/', verifyToken, paymentController.getUserPayments);
router.post('/deposit', verifyToken, paymentController.submitDeposit);
router.post('/withdraw', verifyToken, paymentController.submitWithdrawal);

// ========== ADMIN ROUTES ==========
router.get('/queue', verifyToken, verifyAdmin, paymentController.getAdminQueue);
router.post('/admin/deposit/approve', verifyToken, verifyAdmin, paymentController.adminApproveDeposit);
router.post('/admin/deposit/reject', verifyToken, verifyAdmin, paymentController.adminRejectDeposit);
router.post('/admin/withdraw/approve', verifyToken, verifyAdmin, paymentController.adminApproveWithdrawal);
router.post('/admin/withdraw/reject', verifyToken, verifyAdmin, paymentController.adminRejectWithdrawal);

module.exports = router;
