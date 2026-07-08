const mongoose = require('mongoose');

async function setupIndexes() {
  if (process.env.NODE_ENV === 'test') {
    return; // Skip index creation in mock/test environment
  }
  try {
    const User = mongoose.model('User');
    console.log('🔄 Ensuring unique indexes for User collection...');
    
    // Explicitly rebuild index for User schema fields
    await User.ensureIndexes();
    console.log('✅ User indexes ensured successfully (email, username, phone, tag)');
  } catch (err) {
    console.error('❌ Failed to ensure user database indexes:', err.message);
  }
}

module.exports = setupIndexes;
