const React = require("react");
module.exports = {
  useLiveData: (fetcher) => {
    const fetcherStr = fetcher ? fetcher.toString() : "";
    let data = null;
    if (fetcherStr.includes("notifications")) {
      data = [];
    } else if (fetcherStr.includes("messages") || fetcherStr.includes("Channels")) {
      data = [];
    } else if (fetcherStr.includes("clans") || fetcherStr.includes("Clan") || fetcherStr.includes("getDetails")) {
      data = global.mockClanState || null;
    } else if (fetcherStr.includes("tournaments") || fetcherStr.includes("Tournament") || fetcherStr.includes("getAll")) {
      data = global.mockTournamentState || global.mockListState || null;
    } else if (fetcherStr.includes("auth") || fetcherStr.includes("Profile") || fetcherStr.includes("getProfile")) {
      data = global.mockUserState || null;
    } else {
      data = global.mockClanState || global.mockTournamentState || global.mockUserState || global.mockListState || null;
    }
    return { data, loading: false, error: null, refresh: async () => {} };
  }
};
