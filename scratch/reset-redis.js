const redis = require('redis');

const run = async () => {
  const url = "rediss://default:gQAAAAAAAm5yAAIgcDI3Mzg1OWZmZDQwYzU0MjliOGE0ZDY3Y2VjY2RkYWYzZA@becoming-gazelle-159346.upstash.io:6379";
  console.log("Connecting to Redis...");
  const client = redis.createClient({
    url,
    socket: { tls: true, rejectUnauthorized: false }
  });
  
  client.on('error', (err) => console.error('Redis Error:', err));
  await client.connect();
  console.log("Connected to Redis.");
  
  const keys = await client.keys('ratelimit:*');
  console.log("Found keys:", keys);
  
  if (keys.length > 0) {
    const deletedCount = await client.del(keys);
    console.log(`Successfully deleted ${deletedCount} rate limit keys.`);
  } else {
    console.log("No rate limit keys found.");
  }
  
  await client.quit();
  console.log("Disconnected.");
};

run().catch(console.error);
