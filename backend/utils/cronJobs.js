const cron = require('node-cron');
const Tournament = require('../models/Tournament');

function startCronJobs() {
    // Run every 10 minutes to auto-complete expired tournaments
    cron.schedule('*/10 * * * *', async () => {
        try {
            const now = new Date();
            // Any tournament which started 24+ hours ago and is still in 'live' or 'open' state
            const threshold = new Date(now.getTime() - 24 * 60 * 60 * 1000);

            const result = await Tournament.updateMany(
                {
                    status: { $in: ['open', 'live'] },
                    startsAt: { $lt: threshold }
                },
                { $set: { status: 'completed' } }
            );

            if (result.modifiedCount > 0) {
                console.log(`[CRON] Retired ${result.modifiedCount} expired tournaments targeting 'completed' status.`);
            }

            // Any tournament that started and is still 'open' goes to 'live'
            const liveResult = await Tournament.updateMany(
                {
                    status: 'open',
                    startsAt: { $lt: now }
                },
                { $set: { status: 'live' } }
            );

            if (liveResult.modifiedCount > 0) {
                console.log(`[CRON] Promoted ${liveResult.modifiedCount} tournaments to 'live'.`);
            }
        } catch (err) {
            console.error('[CRON Error]', err);
        }
    });

    console.log('Cron tasks scheduled successfully.');
}

module.exports = { startCronJobs };
