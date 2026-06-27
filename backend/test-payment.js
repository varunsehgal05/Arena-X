const path = require('path');
const Module = require('module');

// Configure Mock DB for Mongoose
process.env.MOCK_DB = 'true';
process.env.JWT_SECRET = 'test_secret';

const originalRequire = Module.prototype.require;
Module.prototype.require = function(id) {
  if (id === 'mongoose') {
    const parentFile = this.filename || '';
    if (!parentFile.includes('mongoose-mock.js')) {
      return originalRequire.call(this, path.join(__dirname, 'mongoose-mock'));
    }
  }
  return originalRequire.apply(this, arguments);
};

const mongoose = require('mongoose');
const fs = require('fs');

const User = require('./models/User');
const { WalletTransaction, PaymentRequest, Leaderboard } = require('./models/index');

async function runTests() {
  console.log('🧪 Starting Payment System & Leaderboard Backend Tests...');

  // Reset/clean mock DB
  const dbPath = path.join(__dirname, 'mock-db.json');
  if (fs.existsSync(dbPath)) {
    const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
    db.users = [
      {
        _id: "6b5358d7a914b766796a6d92",
        id: "6b5358d7a914b766796a6d92",
        name: "Test User",
        username: "testuser_123",
        email: "test_123@arenax.gg",
        password: "hashed_password",
        role: "admin",
        walletBalance: 0,
        banned: false,
        bankDetails: {}
      }
    ];
    db.paymentrequests = [];
    db.wallettransactions = [];
    db.leaderboards = [];
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
  }

  // 1. Check Initial Balance
  let user = await User.findById("6b5358d7a914b766796a6d92");
  console.log(`\n1. Initial wallet balance: ₹${user.walletBalance}`);
  if (user.walletBalance !== 0) throw new Error("Initial balance should be 0");

  // 2. Simulate Deposit Creation
  const amount = 100;
  const depositReq = await PaymentRequest.create({
    user: user._id,
    type: 'deposit',
    amount: amount,
    status: 'pending',
  });
  console.log(`2. Deposit request created: ID ${depositReq._id}, Amount: ₹${depositReq.amount}, Status: ${depositReq.status}`);
  if (depositReq.status !== 'pending' || depositReq.amount !== 100) throw new Error("Invalid deposit request state");

  // 3. Simulate Deposit Confirmation (Screenshot & UPI upload)
  depositReq.upiId = 'testuser@upi';
  depositReq.screenshot = 'data:image/png;base64,mock_screenshot_data';
  depositReq.status = 'in_review';
  await depositReq.save();
  console.log(`3. Deposit request submitted for review: Status: ${depositReq.status}, UPI ID: ${depositReq.upiId}`);
  if (depositReq.status !== 'in_review') throw new Error("Deposit status should be in_review");

  // 4. Simulate Admin Approval of Deposit
  const adminUser = user; // test user is admin
  const payment = await PaymentRequest.findById(depositReq._id);
  payment.status = 'approved';
  payment.reviewedBy = adminUser._id;
  payment.reviewedAt = new Date();
  await payment.save();

  // Credit the user's wallet
  const targetUser = await User.findById(payment.user);
  targetUser.walletBalance += payment.amount;
  await targetUser.save();

  // Create wallet transaction record
  const tx = await WalletTransaction.create({
    user: targetUser._id,
    type: 'credit',
    amount: payment.amount,
    description: 'Deposit approved — UPI Payment',
    reference: payment._id.toString(),
    status: 'completed',
  });
  console.log(`4. Deposit request APPROVED by Admin:`);
  console.log(`   - New user wallet balance: ₹${targetUser.walletBalance}`);
  console.log(`   - Transaction created: ${tx.description}, Amount: +₹${tx.amount}`);
  if (targetUser.walletBalance !== 100) throw new Error("User balance should be 100");

  // 5. Simulate Withdrawal Request
  user = await User.findById("6b5358d7a914b766796a6d92");
  const withdrawAmount = 50;
  
  // Hold the amount (deduct from available balance)
  user.walletBalance -= withdrawAmount;
  user.bankDetails = {
    bankName: "SBI",
    accountNumber: "1234567890",
    ifscCode: "SBIN0001234",
    accountHolder: "Test User",
    upiId: "testuser@upi"
  };
  await user.save();

  const withdrawReq = await PaymentRequest.create({
    user: user._id,
    type: 'withdraw',
    amount: withdrawAmount,
    status: 'pending',
    bankName: user.bankDetails.bankName,
    accountNumber: user.bankDetails.accountNumber,
    ifscCode: user.bankDetails.ifscCode,
    accountHolder: user.bankDetails.accountHolder,
    upiWithdrawId: user.bankDetails.upiId,
  });

  console.log(`5. Withdrawal request submitted:`);
  console.log(`   - Held amount: ₹${withdrawAmount}`);
  console.log(`   - Remaining wallet balance: ₹${user.walletBalance}`);
  console.log(`   - Withdrawal Request ID: ${withdrawReq._id}, Status: ${withdrawReq.status}`);
  if (user.walletBalance !== 50) throw new Error("Remaining balance should be 50");
  if (withdrawReq.status !== 'pending') throw new Error("Withdraw status should be pending");

  // 6. Simulate Admin Approval of Withdrawal
  const withdrawPayment = await PaymentRequest.findById(withdrawReq._id);
  withdrawPayment.status = 'approved';
  withdrawPayment.reviewedBy = adminUser._id;
  withdrawPayment.reviewedAt = new Date();
  await withdrawPayment.save();

  const withdrawUser = await User.findById(withdrawPayment.user);
  const wTx = await WalletTransaction.create({
    user: withdrawUser._id,
    type: 'debit',
    amount: withdrawPayment.amount,
    description: 'Withdrawal processed — Bank Transfer',
    reference: withdrawPayment._id.toString(),
    status: 'completed',
  });
  console.log(`6. Withdrawal APPROVED by Admin:`);
  console.log(`   - Final wallet balance: ₹${withdrawUser.walletBalance}`);
  console.log(`   - Transaction created: ${wTx.description}, Amount: -₹${wTx.amount}`);
  if (withdrawUser.walletBalance !== 50) throw new Error("Final balance should be 50");

  // 7. Simulate Leaderboard Seeding
  console.log(`7. Seeding leaderboard...`);
  const month = new Date().toISOString().slice(0, 7);
  await Leaderboard.create({
    user: user._id,
    month,
    points: 500,
    wins: 10,
    losses: 2,
    elo: 1200
  });
  const board = await Leaderboard.find({ month }).populate('user', 'username');
  console.log(`   - Seeded leaderboard count for ${month}: ${board.length}`);
  console.log(`   - Top player: @${board[0].user.username}, Points: ${board[0].points}, Wins/Losses: ${board[0].wins}/${board[0].losses}, ELO: ${board[0].elo}`);
  if (board.length !== 1) throw new Error("Leaderboard should have 1 entry");

  console.log('\n🎉 ALL BACKEND TESTS PASSED SUCCESSFULLY! ✅');
}

runTests().catch(err => {
  console.error('\n❌ TEST FAILED:', err);
  process.exit(1);
});
