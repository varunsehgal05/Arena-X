const React = require("react");
const TEST_FIXTURES = {
  TOURNAMENTS: [{ id: "t1", title: "Test Cup", game: "CODM", mode: "5v5 MP", status: "open", prizePool: 1000, entryFee: 100, maxTeams: 16, registeredTeams: 8, startsAt: "2026-12-01T18:00:00", host: { name: "Test", verified: true }, tags: [] }],
  CLANS: [{ id: "clan_1", name: "TEST CLAN", tag: "[TST]", wins: 10, losses: 5, members: [], leader: { name: "Leader" }, lineups: [{ name: "Main" }], history: [{ event: "Founded" }] }],
  USER: { id: "u1", name: "TestUser", username: "testuser", tag: "#TEST", role: "player", level: 1, stats: { wins: 0, losses: 0, tournaments: 0, earnings: 0 } },
};
const TEST_RECRUITMENT_PLAYERS = [
  { id: "r1", name: "TestPlayer", avatar: "https://ui-avatars.com/api/?name=Test", role: "Sniper", kd: 3.2, game: "CODM", bio: "Looking for team", discord: "test#1234", availability: "Evenings" },
];
module.exports = {
  api: {
    auth: { getProfile: async () => global.mockUserState || TEST_FIXTURES.USER },
    tournaments: {
      getAll: async () => global.mockListState || TEST_FIXTURES.TOURNAMENTS,
      getById: async () => global.mockTournamentState || TEST_FIXTURES.TOURNAMENTS[0]
    },
    clans: { getDetails: async () => global.mockClanState || TEST_FIXTURES.CLANS[0] },
    communities: { getAll: async () => [], getById: async () => null, getPosts: async () => [] },
    recruitment: { getAll: async () => TEST_RECRUITMENT_PLAYERS },
  },
  ApiError: class ApiError extends Error {}
};
