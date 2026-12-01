import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminRoute } from './components/AdminRoute';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { PlayerCataloguePage } from './pages/PlayerCataloguePage';
import { LiveAuctionPage } from './pages/LiveAuctionPage';
import { SquadManagementPage } from './pages/SquadManagementPage';
import { MatchCentrePage } from './pages/MatchCentrePage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { LandingPage } from './pages/LandingPage';
import { TreatTrackerPage } from './pages/TreatTrackerPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { DailyPointsPage } from './pages/DailyPointsPage';
import { PointsHistoryPage } from './pages/PointsHistoryPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminPlayersPage } from './pages/AdminPlayersPage';
import { AdminAuctionPage } from './pages/AdminAuctionPage';

export const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen bg-[#070d19] flex flex-col justify-between">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute>
                    <ProfileSettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/league/:leagueId/settings"
                element={
                  <ProtectedRoute>
                    <ProfileSettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/league/:leagueId/treat-tracker"
                element={
                  <ProtectedRoute>
                    <TreatTrackerPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/players"
                element={
                  <ProtectedRoute>
                    <PlayerCataloguePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/league/:leagueId/auction"
                element={
                  <ProtectedRoute>
                    <LiveAuctionPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/league/:leagueId/squad"
                element={
                  <ProtectedRoute>
                    <SquadManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/matches"
                element={
                  <ProtectedRoute>
                    <MatchCentrePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/league/:leagueId/matches"
                element={
                  <ProtectedRoute>
                    <MatchCentrePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/league/:leagueId/leaderboard"
                element={
                  <ProtectedRoute>
                    <LeaderboardPage />
                  </ProtectedRoute>
                }
              />

              {/* User Daily Points Routes */}
              <Route
                path="/league/:leagueId/daily-points"
                element={
                  <ProtectedRoute>
                    <DailyPointsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/league/:leagueId/points-history"
                element={
                  <ProtectedRoute>
                    <PointsHistoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/points-history"
                element={
                  <ProtectedRoute>
                    <PointsHistoryPage />
                  </ProtectedRoute>
                }
              />

              {/* Super Admin Exclusive Routes */}
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminDashboardPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/players"
                element={
                  <AdminRoute>
                    <AdminPlayersPage />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/auctions"
                element={
                  <AdminRoute>
                    <AdminAuctionPage />
                  </AdminRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <footer className="border-t border-slate-800/80 bg-[#070d19] py-5 px-4 text-center text-xs text-slate-400">
            <span className="font-semibold text-white">CricAuction</span> – Cricket League Management System • © {new Date().getFullYear()} CricAuction. Real-Time Auctions, Squads &amp; Fantasy Scoring.
          </footer>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
