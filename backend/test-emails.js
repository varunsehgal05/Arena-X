require('dotenv').config();
const { sendEmail } = require('./utils/notifications');

async function testEmails() {
    const targetEmail = 'varun.sehgal02@gmail.com';
    const userName = 'Varun';

    console.log('Sending Test Emails to', targetEmail);

    try {
        // 1. Test Welcome Email
        console.log('1. Dispatching Welcome Email...');
        await sendEmail(
            targetEmail,
            'Welcome to ARENA X!',
            `Hi ${userName},\n\nWelcome to ARENA X — your ultimate destination for competitive esports and tournaments!\n\nWe are thrilled to have you on board. Prepare to battle, climb the leaderboards, and turn your gaming skills into real rewards.\n\nGood luck,\nThe Arena X Team`
        );

        // 2. Test Security Alert Email
        console.log('\n2. Dispatching Security Alert Email...');
        await sendEmail(
            targetEmail,
            'Security Alert: New Login Detected',
            `Hello ${userName},\n\nA login was just detected on your account from a new location:\n\nLocation: London, United Kingdom\nDevice: Chrome / Mac OS\nIP Address: 192.168.1.55\n\nIf this was not you, please secure your account immediately by resetting your password.`
        );

        // 3. Test OTP/2FA Email (To test the monospace digit block)
        console.log('\n3. Dispatching OTP Verification Email...');
        await sendEmail(
            targetEmail,
            'Your 2-Step Verification Code',
            `Hello ${userName},\n\nYour 2-step verification code is: 849201. It is valid for 5 minutes.`
        );

        console.log('\nAll emails processed. Check the inbox (or spam folder) for the results!');
    } catch (error) {
        console.error('Failed to send test emails:', error);
    }
}

testEmails();
