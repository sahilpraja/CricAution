import axios from 'axios';

const rawApiBase = (import.meta.env.VITE_API_BASE_URL || '/api').trim().replace(/\/+$/, '');

export const apiClient = axios.create({
  baseURL: rawApiBase,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 180000, // Allow Render Free Tier cold-start wake-up (~60-150s)
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('cricauction_auth_token') || localStorage.getItem('dpl_auth_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    // Retry once on cold-start timeout or transient network failure for auth endpoints
    if (
      config &&
      !config._retried &&
      (error.code === 'ECONNABORTED' || (!error.response && error.message === 'Network Error')) &&
      (config.url?.includes('/auth/login') || config.url?.includes('/auth/register') || config.method === 'get')
    ) {
      config._retried = true;
      await new Promise((resolve) => setTimeout(resolve, 2500));
      return apiClient(config);
    }

    if (error.response && error.response.status === 401) {
      localStorage.removeItem('cricauction_auth_token');
      localStorage.removeItem('cricauction_auth_user');
      localStorage.removeItem('dpl_auth_token');
      localStorage.removeItem('dpl_auth_user');
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: async (data) => {
    const res = await apiClient.post('/auth/register', data);
    return res.data;
  },
  login: async (credentials) => {
    const res = await apiClient.post('/auth/login', credentials);
    return res.data;
  },
  getMe: async () => {
    const res = await apiClient.get('/auth/me');
    return res.data;
  },
  updateProfile: async (data) => {
    const res = await apiClient.put('/auth/profile', data);
    return res.data;
  },
  changePassword: async (data) => {
    const res = await apiClient.put('/auth/change-password', data);
    return res.data;
  },
};

export const leagueAPI = {
  createLeague: async (data) => {
    const res = await apiClient.post('/leagues', data);
    return res.data;
  },
  joinLeague: async (data) => {
    const res = await apiClient.post('/leagues/join', data);
    return res.data;
  },
  getMyLeagues: async () => {
    const res = await apiClient.get('/leagues/my');
    return res.data;
  },
  getLeagueDetails: async (leagueId) => {
    const res = await apiClient.get(`/leagues/${leagueId}`);
    return res.data;
  },
  getFranchises: async (leagueId) => {
    const res = await apiClient.get(`/leagues/${leagueId}/franchises`);
    return res.data;
  },
  updateSettings: async (leagueId, data) => {
    const res = await apiClient.put(`/leagues/${leagueId}/settings`, data);
    return res.data;
  },
  deleteLeague: async (leagueId) => {
    const res = await apiClient.delete(`/leagues/${leagueId}`);
    return res.data;
  },
};

export const playerAPI = {
  getPlayers: async (params = {}) => {
    const res = await apiClient.get('/players', { params });
    return res.data;
  },
  getPlayerById: async (id) => {
    const res = await apiClient.get(`/players/${id}`);
    return res.data;
  },
  getFilterOptions: async () => {
    const res = await apiClient.get('/players/filter-options');
    return res.data;
  },
  seedPlayers: async () => {
    const res = await apiClient.post('/players/seed');
    return res.data;
  },
  importCsvFile: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post('/players/import-csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  importCsvText: async (csvText) => {
    const res = await apiClient.post('/players/import-csv-text', csvText, {
      headers: { 'Content-Type': 'text/plain' },
    });
    return res.data;
  },
};

export const auctionAPI = {
  getState: async (leagueId) => {
    const res = await apiClient.get(`/auctions/${leagueId}`);
    return res.data;
  },
  start: async (leagueId) => {
    const res = await apiClient.post(`/auctions/${leagueId}/start`);
    return res.data;
  },
  pause: async (leagueId) => {
    const res = await apiClient.post(`/auctions/${leagueId}/pause`);
    return res.data;
  },
  nominate: async (leagueId, playerId) => {
    const res = await apiClient.post(`/auctions/${leagueId}/nominate`, { playerId });
    return res.data;
  },
  nominateNext: async (leagueId) => {
    const res = await apiClient.post(`/auctions/${leagueId}/nominate-next`);
    return res.data;
  },
  placeBid: async (leagueId, auctionLotId, bidAmountCr) => {
    const res = await apiClient.post(`/auctions/${leagueId}/bid`, { auctionLotId, bidAmountCr });
    return res.data;
  },
  reAuction: async (leagueId, lotId) => {
    const res = await apiClient.post(`/auctions/${leagueId}/re-auction/${lotId}`);
    return res.data;
  },
  getHistory: async (leagueId) => {
    const res = await apiClient.get(`/auctions/${leagueId}/history`);
    return res.data;
  },
  deleteAuction: async (leagueId) => {
    const res = await apiClient.delete(`/auctions/${leagueId}`);
    return res.data;
  },
  optOut: async (leagueId, lotId) => {
    const res = await apiClient.post(`/auctions/${leagueId}/lots/${lotId}/opt-out`);
    return res.data;
  },
  skip: async (leagueId, lotId) => {
    const res = await apiClient.post(`/auctions/${leagueId}/lots/${lotId}/skip`);
    return res.data;
  },
};

export const squadAPI = {
  getAllSquads: async (leagueId) => {
    const res = await apiClient.get(`/leagues/${leagueId}/squads`);
    return res.data;
  },
  getMySquad: async (leagueId) => {
    const res = await apiClient.get(`/leagues/${leagueId}/squads/my`);
    return res.data;
  },
  getFranchiseSquad: async (leagueId, franchiseId) => {
    const res = await apiClient.get(`/leagues/${leagueId}/squads/${franchiseId}`);
    return res.data;
  },
  setCaptainAndVC: async (leagueId, { captainPlayerId, viceCaptainPlayerId }) => {
    const res = await apiClient.post(`/leagues/${leagueId}/squads/captain`, {
      captainPlayerId,
      viceCaptainPlayerId,
    });
    return res.data;
  },
};

export const matchAPI = {
  getAllMatches: async () => {
    const res = await apiClient.get('/matches');
    return res.data;
  },
  getMatchById: async (matchId) => {
    const res = await apiClient.get(`/matches/${matchId}`);
    return res.data;
  },
  getScorecard: async (matchId) => {
    const res = await apiClient.get(`/matches/${matchId}/scorecard`);
    return res.data;
  },
  submitScorecard: async (matchId, performances) => {
    const res = await apiClient.post(`/matches/${matchId}/scorecard`, performances);
    return res.data;
  },
  simulateMatch: async (matchId) => {
    const res = await apiClient.post(`/matches/${matchId}/simulate`);
    return res.data;
  },
};

export const leaderboardAPI = {
  getLeaderboard: async (leagueId) => {
    const res = await apiClient.get(`/leagues/${leagueId}/leaderboard`);
    return res.data;
  },
  getTreatTracker: async (leagueId) => {
    const res = await apiClient.get(`/leagues/${leagueId}/leaderboard/treat-tracker`);
    return res.data;
  },
  getSeasonStats: async (leagueId) => {
    const res = await apiClient.get(`/leagues/${leagueId}/leaderboard/season-stats`);
    return res.data;
  },
  broadcastLeaderboard: async (leagueId) => {
    const res = await apiClient.post(`/leagues/${leagueId}/leaderboard/broadcast`);
    return res.data;
  },
};

export const scoringAPI = {
  getRules: async () => {
    const res = await apiClient.get('/scoring-rules');
    return res.data;
  },
};

export const treatPollAPI = {
  getTreatPoll: async (leagueId) => {
    const res = await apiClient.get(`/leagues/${leagueId}/treat-poll`);
    return res.data;
  },
  castVote: async (leagueId, venueId) => {
    const res = await apiClient.post(`/leagues/${leagueId}/treat-poll/vote`, { venueId });
    return res.data;
  },
};

export const adminAPI = {
  getOverviewStats: async () => {
    const res = await apiClient.get('/admin/overview');
    return res.data;
  },
  addPlayer: async (data) => {
    const res = await apiClient.post('/admin/players', data);
    return res.data;
  },
  updatePlayer: async (id, data) => {
    const res = await apiClient.put(`/admin/players/${id}`, data);
    return res.data;
  },
  deletePlayer: async (id) => {
    const res = await apiClient.delete(`/admin/players/${id}`);
    return res.data;
  },
  togglePlayerActive: async (id) => {
    const res = await apiClient.put(`/admin/players/${id}/toggle-active`);
    return res.data;
  },
  getAllAuctions: async () => {
    const res = await apiClient.get('/admin/auctions');
    return res.data;
  },
  createAuction: async (data) => {
    const res = await apiClient.post('/admin/auctions', data);
    return res.data;
  },
  getAuction: async (id) => {
    const res = await apiClient.get(`/admin/auctions/${id}`);
    return res.data;
  },
  updateAuction: async (id, data) => {
    const res = await apiClient.put(`/admin/auctions/${id}`, data);
    return res.data;
  },
  deleteAuction: async (id) => {
    const res = await apiClient.delete(`/admin/auctions/${id}`);
    return res.data;
  },
  selectAuctionPlayers: async (auctionId, playerIds) => {
    const res = await apiClient.post(`/admin/auctions/${auctionId}/select-players`, { playerIds });
    return res.data;
  },
  getAuctionSelectedPlayers: async (auctionId) => {
    const res = await apiClient.get(`/admin/auctions/${auctionId}/selected-players`);
    return res.data;
  },
  lockAuctionSelection: async (auctionId, isLocked) => {
    const res = await apiClient.put(`/admin/auctions/${auctionId}/lock?isLocked=${isLocked}`);
    return res.data;
  },
  correctPoints: async (dailyPointId, newPoints, reason) => {
    const res = await apiClient.put(`/admin/points/${dailyPointId}?newPoints=${newPoints}&reason=${encodeURIComponent(reason || '')}`);
    return res.data;
  },
  getFinalResults: async (leagueId) => {
    const res = await apiClient.get(`/admin/final-results/${leagueId}`);
    return res.data;
  },
  updateFinalResults: async (leagueId, data) => {
    const res = await apiClient.put(`/admin/final-results/${leagueId}`, data);
    return res.data;
  },
  getAllLeagues: async () => {
    const res = await apiClient.get('/admin/leagues');
    return res.data;
  },
  deleteLeague: async (leagueId) => {
    const res = await apiClient.delete(`/admin/leagues/${leagueId}`);
    return res.data;
  },
  getAllPlayers: async () => {
    const res = await apiClient.get('/admin/players/all');
    return res.data;
  },
  getFranchisePlayers: async (franchiseId) => {
    const res = await apiClient.get(`/admin/franchises/${franchiseId}/players`);
    return res.data;
  },
  addFranchisePlayer: async (franchiseId, payload) => {
    const res = await apiClient.post(`/admin/franchises/${franchiseId}/players`, payload);
    return res.data;
  },
  replaceFranchisePlayer: async (franchiseId, purchaseId, payload) => {
    const res = await apiClient.put(`/admin/franchises/${franchiseId}/purchases/${purchaseId}/replace`, payload);
    return res.data;
  },
  adjustFranchisePurse: async (franchiseId, payload) => {
    const res = await apiClient.put(`/admin/franchises/${franchiseId}/purse`, payload);
    return res.data;
  },
};

export const pointsAPI = {
  getMyPlayers: async (leagueId) => {
    const res = await apiClient.get(`/points/my-players?leagueId=${leagueId}`);
    return res.data;
  },
  submitDailyPoints: async (data) => {
    const res = await apiClient.post('/points/submit', data);
    return res.data;
  },
  getHistory: async (params = {}) => {
    const res = await apiClient.get('/points/history', { params });
    return res.data;
  },
  getLeaguePoints: async (leagueId) => {
    const res = await apiClient.get(`/points/league/${leagueId}`);
    return res.data;
  },
};

export const healthAPI = {
  check: async () => {
    const res = await apiClient.get('/health');
    return res.data;
  },
};
