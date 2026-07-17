const redis = require('./redis');

function dmKey(userA, userB) {
  return `chat:dm:${[userA.toString(), userB.toString()].sort().join(':')}`;
}

function clanKey(clanId) {
  return `chat:clan:${clanId.toString()}`;
}

function groupKey(groupId) {
  return `chat:group:${groupId.toString()}`;
}

function globalKey(game) {
  return `chat:global:${game.toString()}`;
}

async function invalidateDM(userA, userB) {
  await redis.del(dmKey(userA, userB));
}

async function invalidateClan(clanId) {
  await redis.del(clanKey(clanId));
}

async function invalidateGroup(groupId) {
  await redis.del(groupKey(groupId));
}

async function invalidateGlobal(game) {
  await redis.del(globalKey(game));
}

module.exports = { dmKey, clanKey, groupKey, globalKey, invalidateDM, invalidateClan, invalidateGroup, invalidateGlobal };
